import { Suspense } from "react";
import ProductList from "../components/customer/ProductList";

export default function Home() {
  return (
    <main className="p-10">
      <h1 className="text-3xl font-bold mb-6">Marketplace</h1>

      <h2 className="text-xl font-semibold mb-4">Danh sách sản phẩm</h2>

      <Suspense
        fallback={
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="border rounded-xl p-5 text-gray-400">
              Đang tải sản phẩm...
            </div>
          </div>
        }
      >
        <ProductList />
      </Suspense>
    </main>
  );
}
