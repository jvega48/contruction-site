import { Metadata } from "next";
import { SwaggerUiClient } from "./swagger-ui-client";

export const metadata: Metadata = {
  title: "API Documentation | Ubices Construction",
};

export default function ApiDocsPage() {
  return (
    <div className="min-h-screen bg-white">
      <SwaggerUiClient />
    </div>
  );
}
