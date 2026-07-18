import { NextResponse } from "next/server";

const spec = {
  openapi: "3.0.3",
  info: {
    title: "Ubices Construction API",
    version: "1.0.0",
    description:
      "Internal REST API for Ubices Construction. Authenticate with an active Supabase session cookie (staff role required).",
  },
  servers: [{ url: "/api/v1" }],
  paths: {
    "/auth/me": {
      get: {
        summary: "Get the current authenticated staff user",
        responses: { "200": { description: "OK" }, "401": { description: "Unauthorized" } },
      },
    },
    "/projects": {
      get: {
        summary: "List projects",
        responses: { "200": { description: "OK" }, "401": { description: "Unauthorized" } },
      },
    },
    "/projects/{id}": {
      get: {
        summary: "Get a project by ID",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: {
          "200": { description: "OK" },
          "401": { description: "Unauthorized" },
          "404": { description: "Not found" },
        },
      },
    },
    "/invoices": {
      get: {
        summary: "List invoices",
        responses: { "200": { description: "OK" }, "401": { description: "Unauthorized" } },
      },
    },
    "/invoices/{id}": {
      get: {
        summary: "Get an invoice by ID",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: {
          "200": { description: "OK" },
          "401": { description: "Unauthorized" },
          "404": { description: "Not found" },
        },
      },
    },
    "/clients": {
      get: {
        summary: "List clients",
        responses: { "200": { description: "OK" }, "401": { description: "Unauthorized" } },
      },
    },
    "/clients/{id}": {
      get: {
        summary: "Get a client by ID",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: {
          "200": { description: "OK" },
          "401": { description: "Unauthorized" },
          "404": { description: "Not found" },
        },
      },
    },
    "/payments": {
      get: {
        summary: "List payments",
        responses: { "200": { description: "OK" }, "401": { description: "Unauthorized" } },
      },
    },
    "/employees": {
      get: {
        summary: "List employee records",
        responses: { "200": { description: "OK" }, "401": { description: "Unauthorized" } },
      },
    },
    "/reports/summary": {
      get: {
        summary: "Get company-wide financial and project summary",
        responses: { "200": { description: "OK" }, "401": { description: "Unauthorized" } },
      },
    },
  },
};

export async function GET() {
  return NextResponse.json(spec);
}
