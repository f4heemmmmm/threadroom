import { getProducts } from "@/lib/actions/products";
import { PageHeader, ProductsTable, AddProductButton, ImportProductsDialog } from "@/components/admin";

export default async function ProductsPage() {
  const products = await getProducts();

  return (
    <div className="space-y-8">
      <PageHeader
        title="products"
        description="manage your product catalog"
        action={
          <div className="flex items-center gap-2">
            <ImportProductsDialog />
            <AddProductButton />
          </div>
        }
      />
      <ProductsTable products={products} />
    </div>
  );
}
