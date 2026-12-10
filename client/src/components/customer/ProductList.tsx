import { connection } from "next/server";

type Product = {
  _id: string;
  name: string;
  price: number;
  description: string;
  stock: number;
};

async function getProducts(): Promise<Product[]> {
  await connection();
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;

  try {
    const response = await fetch(`${apiUrl}/products`, {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("API request failed");
    }

    const result = await response.json();
    return Array.isArray(result.data) ? result.data : [];
  } catch (error) {
    console.error(error);
    return [];
  }
}

export default async function ProductList() {
  const products = await getProducts();

  if (products.length === 0) {
    return <p className="text-gray-500">Chưa có sản phẩm nào.</p>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      {products.map((product) => (
        <div key={product._id} className="border rounded-xl p-5">
          <h3 className="font-bold text-lg">{product.name}</h3>
          <p className="text-gray-600 mt-2">{product.description}</p>
          <p className="font-semibold mt-3">
            {product.price.toLocaleString("vi-VN")}đ
          </p>
          <p className="text-sm text-gray-500">Còn lại: {product.stock}</p>
        </div>
      ))}
    </div>
  );
}
