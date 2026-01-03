import Link from "next/link";
import { Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui";
import { ROUTES } from "@/constants";

export function AddProductButton() {
  return (
    <Link
      href={`${ROUTES.ADMIN.PRODUCTS}/new`}
      className={buttonVariants({ size: "sm" })}
    >
      <Plus className="mr-2 h-4 w-4" />
      add product
    </Link>
  );
}
