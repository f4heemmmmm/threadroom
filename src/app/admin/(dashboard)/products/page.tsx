import { getProducts } from "@/lib/actions/products";
import { PageHeader, ProductsTable, AddProductButton } from "@/components/admin";

export default async function ProductsPage() {
  const products = await getProducts();

  return (
    <div className="space-y-8">
      <PageHeader
        title="products"
        description="manage your product catalog"
        action={<AddProductButton />}
      />
      <ProductsTable products={products} />
    </div>
  );
}
