"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Package, Trash2 } from "lucide-react";
import { Button, ConfirmDialog, EmptyState } from "@/components/ui";
import { deleteProduct } from "@/lib/actions/products";
import { ROUTES } from "@/constants";
import { toast } from "sonner";
import type { Product } from "@/types";

interface ProductsTableProps {
  products: Product[];
}

interface DeleteState {
  open: boolean;
  product: { id: string; name: string } | null;
}

export function ProductsTable({ products }: ProductsTableProps) {
  const [deleteState, setDeleteState] = React.useState<DeleteState>({
    open: false,
    product: null,
  });
  const [isDeleting, setIsDeleting] = React.useState(false);

  const openDeleteDialog = (product: { id: string; name: string }) => {
    setDeleteState({ open: true, product });
  };

  const closeDeleteDialog = () => {
    if (!isDeleting) {
      setDeleteState({ open: false, product: null });
    }
  };

  const handleDelete = async () => {
    if (!deleteState.product) return;

    setIsDeleting(true);
    const result = await deleteProduct(deleteState.product.id);

    if (result.success) {
      toast.success("product deleted successfully");
      setDeleteState({ open: false, product: null });
    } else {
      toast.error(result.error || "failed to delete product");
    }

    setIsDeleting(false);
  };

  if (products.length === 0) {
    return (
      <EmptyState
        icon={Package}
        title="no products yet"
        description="add your first product to get started"
      />
    );
  }

  return (
    <>
      <div className="overflow-hidden rounded-lg border border-border">
        <table className="w-full">
          <thead className="border-b border-border bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">
                product
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">
                category
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">
                price
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">
                status
              </th>
              <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground">
                actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {products.map((product) => (
              <tr key={product.id} className="hover:bg-muted/30">
                <td className="px-4 py-3">
                  <Link
                    href={`${ROUTES.ADMIN.PRODUCTS}/${product.id}`}
                    className="flex items-center gap-3 rounded-md group focus-ring"
                  >
                    <div className="relative h-10 w-10 overflow-hidden rounded bg-muted">
                      {product.image ? (
                        <Image
                          src={product.image}
                          alt={product.name}
                          fill
                          className="object-cover"
                          sizes="40px"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[8px] text-muted-foreground">
                          no img
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-medium group-hover:underline">{product.name}</p>
                      <p className="text-xs text-muted-foreground">{product.brand}</p>
                    </div>
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <span className="text-sm text-muted-foreground">{product.category}</span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm">${product.price.toLocaleString()}</span>
                    {product.original_price && product.original_price > product.price && (
                      <span className="text-xs text-muted-foreground line-through">
                        ${product.original_price.toLocaleString()}
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex rounded-full px-2 py-0.5 text-xs ${
                      product.in_stock
                        ? "bg-green-500/10 text-green-500"
                        : "bg-red-500/10 text-red-500"
                    }`}
                  >
                    {product.in_stock ? "in stock" : "out of stock"}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openDeleteDialog({ id: product.id, name: product.name })}
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span className="sr-only">Delete {product.name}</span>
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={deleteState.open}
        onOpenChange={(open) => !open && closeDeleteDialog()}
        title="delete product"
        description={`Are you sure you want to delete "${deleteState.product?.name}"? This action cannot be undone.`}
        confirmLabel="delete"
        cancelLabel="cancel"
        variant="danger"
        loading={isDeleting}
        onConfirm={handleDelete}
      />
    </>
  );
}
