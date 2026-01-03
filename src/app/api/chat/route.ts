import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit, validateArrayIndex } from "@/lib/security";
import type { Product } from "@/types";

// Rate limiting configuration (OWASP A04:2021 - Insecure Design)
const RATE_LIMIT_CONFIG = {
  maxRequests: 20, // Max requests per window
  windowMs: 60 * 1000, // 1 minute window
};

// Max message length to prevent abuse
const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_LENGTH = 20;

// Lazy initialize OpenAI client to avoid build-time errors
let openaiClient: OpenAI | null = null;

function getOpenAIClient(): OpenAI {
  if (!openaiClient) {
    openaiClient = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }
  return openaiClient;
}

interface SearchCriteria {
  query?: string;
  category?: string;
  brand?: string;
  color?: string;
  size?: string;
  minPrice?: number;
  maxPrice?: number;
}

interface StylingRequest {
  baseProductIndex?: number; // 1-indexed reference to shown product
  baseCategory?: string;
  baseColor?: string;
  occasion?: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  products?: Array<{
    id: string;
    name: string;
    brand: string;
    price: number;
    color?: string;
    category?: string;
    sizes?: string[];
  }>;
}

interface ChatResponse {
  message: string;
  products: Product[];
}

// Category pairing rules for outfit recommendations
const CATEGORY_PAIRINGS: Record<string, string[]> = {
  outerwear: ["tops", "bottoms", "knitwear"],
  tops: ["bottoms", "outerwear", "knitwear"],
  bottoms: ["tops", "outerwear", "footwear", "knitwear"],
  knitwear: ["bottoms", "outerwear", "tops"],
  footwear: ["bottoms", "tops"],
};

// Complementary colors for styling
const COLOR_COMPLEMENTS: Record<string, string[]> = {
  black: ["white", "grey", "cream", "beige", "navy"],
  white: ["black", "navy", "blue", "grey", "beige"],
  navy: ["white", "cream", "beige", "grey", "brown"],
  grey: ["black", "white", "navy", "blue", "burgundy"],
  beige: ["black", "navy", "brown", "white", "burgundy"],
  cream: ["black", "navy", "brown", "grey", "burgundy"],
  brown: ["beige", "cream", "white", "navy", "black"],
  blue: ["white", "grey", "beige", "cream", "brown"],
  burgundy: ["grey", "cream", "beige", "black", "navy"],
  green: ["beige", "cream", "brown", "white", "grey"],
  red: ["black", "white", "grey", "navy", "cream"],
};

// System prompt with styling support
const SYSTEM_PROMPT = `You're a fashion-savvy shopping assistant for threadroom. Handle product searches AND outfit styling.

Output JSON with one of these formats:

1. Product search:
{"t":"search","s":{"q":"query","c":"category","b":"brand","co":"color","sz":"size","mn":minPrice,"mx":maxPrice},"m":"brief response"}

2. Styling/outfit request (when user asks "what goes with", "style this", "complete the look", "pair with", "outfit ideas"):
{"t":"style","st":{"i":productIndex,"c":"baseCategory","co":"baseColor","o":"occasion"},"m":"brief response"}
- i: 1-indexed product from last shown (e.g., "the first one" = 1)
- c: category of item to style (from context)
- co: color of item to style
- o: occasion like casual, formal, date, work (optional)

3. General chat:
{"t":"chat","m":"response"}

Contextual references:
- "what goes with this/that" → styling with last shown product
- "style the second one" → i:2
- "outfit for a date" → o:"date"
- "complete this look" → styling request

Categories: outerwear,tops,bottoms,knitwear,footwear
Keep "m" under 15 words. Be friendly and fashion-forward.`;

// Build conversation context for OpenAI
function buildConversationMessages(
  history: ChatMessage[]
): Array<{ role: "user" | "assistant"; content: string }> {
  const messages: Array<{ role: "user" | "assistant"; content: string }> = [];
  const recentHistory = history.slice(-6);

  for (const msg of recentHistory) {
    if (msg.role === "user") {
      messages.push({ role: "user", content: msg.content });
    } else {
      let content = msg.content;
      if (msg.products && msg.products.length > 0) {
        const productSummary = msg.products
          .map(
            (p, i) =>
              `${i + 1}.${p.name}($${p.price},${p.brand},${p.category || ""},${p.color || ""})`
          )
          .join(" ");
        content += ` [shown:${productSummary}]`;
      }
      messages.push({ role: "assistant", content });
    }
  }

  return messages;
}

// Get last shown products from history
function getLastShownProducts(history: ChatMessage[]): ChatMessage["products"] {
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].products && history[i].products!.length > 0) {
      return history[i].products;
    }
  }
  return undefined;
}

async function searchProducts(criteria: SearchCriteria): Promise<Product[]> {
  const supabase = await createClient();

  let query = supabase.from("products").select("*");

  if (criteria.category) {
    query = query.ilike("category", `%${criteria.category}%`);
  }
  if (criteria.brand) {
    query = query.ilike("brand", `%${criteria.brand}%`);
  }
  if (criteria.color) {
    query = query.ilike("color", `%${criteria.color}%`);
  }
  if (criteria.minPrice) {
    query = query.gte("price", criteria.minPrice);
  }
  if (criteria.maxPrice) {
    query = query.lte("price", criteria.maxPrice);
  }

  const { data, error } = await query
    .order("created_at", { ascending: false })
    .limit(10);

  if (error) {
    console.error("Error searching products:", error);
    return [];
  }

  let products = data || [];

  if (criteria.query && products.length > 0) {
    const queryLower = criteria.query.toLowerCase();
    // Handle singular/plural: "blouses" -> "blouse", "blouse" -> "blouse"
    const queryBase = queryLower.replace(/e?s$/, "");

    products = products.filter((p) => {
      const nameLower = p.name.toLowerCase();
      const descLower = p.description.toLowerCase();
      const nameBase = nameLower.replace(/e?s$/, "");

      // Match query against name/description (handles plurals both ways)
      return (
        nameLower.includes(queryLower) ||
        nameLower.includes(queryBase) ||
        descLower.includes(queryLower) ||
        descLower.includes(queryBase) ||
        queryLower.includes(nameBase) ||
        queryBase.includes(nameBase)
      );
    });
  }

  if (criteria.size && products.length > 0) {
    const sizeLower = criteria.size.toLowerCase();
    products = products.filter((p) =>
      p.sizes.some((s: string) => s.toLowerCase() === sizeLower)
    );
  }

  return products;
}

// Search for complementary products for outfit styling
async function searchComplementaryProducts(
  baseCategory: string,
  baseColor: string,
  excludeIds: string[] = []
): Promise<Product[]> {
  const supabase = await createClient();

  // Get complementary categories
  const pairCategories =
    CATEGORY_PAIRINGS[baseCategory.toLowerCase()] || Object.keys(CATEGORY_PAIRINGS);

  // Get complementary colors
  const baseColorLower = baseColor?.toLowerCase() || "";
  const complementColors = COLOR_COMPLEMENTS[baseColorLower] || [];

  // Build query for complementary products
  let query = supabase.from("products").select("*");

  // Filter to complementary categories
  if (pairCategories.length > 0) {
    query = query.in("category", pairCategories);
  }

  // Exclude already shown products
  if (excludeIds.length > 0) {
    query = query.not("id", "in", `(${excludeIds.join(",")})`);
  }

  const { data, error } = await query
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    console.error("Error searching complementary products:", error);
    return [];
  }

  let products = data || [];

  // Score products by color compatibility
  if (complementColors.length > 0 && products.length > 0) {
    products = products.sort((a, b) => {
      const aColorMatch = complementColors.some((c) =>
        a.color?.toLowerCase().includes(c)
      );
      const bColorMatch = complementColors.some((c) =>
        b.color?.toLowerCase().includes(c)
      );

      // Also consider neutral colors as good matches
      const neutrals = ["black", "white", "grey", "gray", "cream", "beige"];
      const aIsNeutral = neutrals.some((n) => a.color?.toLowerCase().includes(n));
      const bIsNeutral = neutrals.some((n) => b.color?.toLowerCase().includes(n));

      const aScore = (aColorMatch ? 2 : 0) + (aIsNeutral ? 1 : 0);
      const bScore = (bColorMatch ? 2 : 0) + (bIsNeutral ? 1 : 0);

      return bScore - aScore;
    });
  }

  // Return top matches, ensuring variety in categories
  const result: Product[] = [];
  const seenCategories = new Set<string>();

  for (const product of products) {
    if (result.length >= 6) break;

    // Prefer variety in categories
    if (seenCategories.has(product.category) && result.length < 3) {
      continue;
    }

    result.push(product);
    seenCategories.add(product.category);
  }

  // Fill remaining slots if needed
  for (const product of products) {
    if (result.length >= 6) break;
    if (!result.includes(product)) {
      result.push(product);
    }
  }

  return result;
}

export async function POST(request: NextRequest) {
  try {
    // Rate limiting by IP (OWASP A04:2021)
    const clientIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";
    const rateLimitKey = `chat:${clientIp}`;
    const rateLimit = checkRateLimit(rateLimitKey, RATE_LIMIT_CONFIG);

    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        {
          status: 429,
          headers: {
            "Retry-After": Math.ceil((rateLimit.resetAt - Date.now()) / 1000).toString(),
            "X-RateLimit-Remaining": "0",
          },
        }
      );
    }

    const body = await request.json();
    const { message, history = [] } = body;

    // Input validation (OWASP A03:2021 - Injection)
    if (!message || typeof message !== "string") {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    // Message length validation
    if (message.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json(
        { error: `Message too long. Maximum ${MAX_MESSAGE_LENGTH} characters.` },
        { status: 400 }
      );
    }

    // Validate history is an array
    if (!Array.isArray(history)) {
      return NextResponse.json(
        { error: "Invalid history format" },
        { status: 400 }
      );
    }

    // Limit history length to prevent abuse
    const sanitizedHistory = history.slice(-MAX_HISTORY_LENGTH);

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: "OpenAI API key not configured" },
        { status: 500 }
      );
    }

    const conversationMessages = buildConversationMessages(sanitizedHistory);
    conversationMessages.push({ role: "user", content: message });

    const openai = getOpenAIClient();
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        ...conversationMessages,
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_tokens: 150,
    });

    const responseText = completion.choices[0]?.message?.content;

    if (!responseText) {
      return NextResponse.json(
        { error: "No response from AI" },
        { status: 500 }
      );
    }

    try {
      const raw = JSON.parse(responseText);
      const type = raw.t || "chat";
      const friendlyMessage = raw.m || "";

      // Handle general chat
      if (type === "chat" || (!raw.s && !raw.st)) {
        return NextResponse.json({
          message: friendlyMessage,
          products: [],
        } as ChatResponse);
      }

      // Handle styling request
      if (type === "style" && raw.st) {
        const styling: StylingRequest = {
          baseProductIndex: raw.st.i,
          baseCategory: raw.st.c,
          baseColor: raw.st.co,
          occasion: raw.st.o,
        };

        // Get base product from history if index specified
        let baseCategory = styling.baseCategory || "";
        let baseColor = styling.baseColor || "";
        const excludeIds: string[] = [];

        if (styling.baseProductIndex) {
          const lastProducts = getLastShownProducts(sanitizedHistory);
          if (lastProducts && lastProducts.length > 0) {
            // Validate array index to prevent out-of-bounds access (OWASP A03:2021)
            const safeIndex = validateArrayIndex(styling.baseProductIndex, lastProducts.length);
            if (safeIndex >= 0) {
              const baseProduct = lastProducts[safeIndex];
              baseCategory = baseProduct.category || baseCategory;
              baseColor = baseProduct.color || baseColor;
              excludeIds.push(baseProduct.id);
            }
          }
        }

        // Search for complementary products
        const products = await searchComplementaryProducts(
          baseCategory,
          baseColor,
          excludeIds
        );

        let responseMessage = friendlyMessage;
        if (products.length === 0) {
          responseMessage = friendlyMessage
            ? `${friendlyMessage} couldn't find matching pieces.`
            : "no styling suggestions found. try a different item.";
        } else {
          responseMessage = friendlyMessage
            ? `${friendlyMessage} here are ${products.length} pieces to complete the look:`
            : `found ${products.length} pieces that pair well:`;
        }

        return NextResponse.json({
          message: responseMessage,
          products,
        } as ChatResponse);
      }

      // Handle product search
      if (type === "search" && raw.s) {
        const searchCriteria: SearchCriteria = {
          query: raw.s.q || undefined,
          category: raw.s.c || undefined,
          brand: raw.s.b || undefined,
          color: raw.s.co || undefined,
          size: raw.s.sz || undefined,
          minPrice: raw.s.mn || undefined,
          maxPrice: raw.s.mx || undefined,
        };

        const products = await searchProducts(searchCriteria);

        let responseMessage = friendlyMessage;
        if (products.length === 0) {
          responseMessage = friendlyMessage
            ? `${friendlyMessage} no matches found.`
            : "no products found. try different criteria.";
        } else {
          responseMessage = friendlyMessage
            ? `${friendlyMessage} found ${products.length}:`
            : `found ${products.length} item${products.length > 1 ? "s" : ""}:`;
        }

        return NextResponse.json({
          message: responseMessage,
          products,
        } as ChatResponse);
      }

      // Fallback
      return NextResponse.json({
        message: friendlyMessage || "how can i help you find something?",
        products: [],
      } as ChatResponse);
    } catch {
      return NextResponse.json(
        {
          message: "sorry, could you rephrase that?",
          products: [],
        } as ChatResponse,
        { status: 200 }
      );
    }
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    );
  }
}
