"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function createBlogPost(formData: FormData) {
  await getAdminSession();

  const title = (formData.get("title") as string)?.trim();
  const content = (formData.get("content") as string)?.trim();

  if (!title || !content) {
    return { error: "Title and content are required." };
  }

  const published = formData.get("published") === "on";

  const post = await prisma.blogPost.create({
    data: {
      title,
      slug: slugify(title),
      excerpt: (formData.get("excerpt") as string) || null,
      content,
      category: (formData.get("category") as string) || null,
      coverImage: (formData.get("coverImage") as string) || null,
      published,
      publishedAt: published ? new Date() : null,
    },
  });

  revalidatePath("/admin/cms");
  revalidatePath("/blog");
  redirect(`/admin/cms/blog/${post.id}`);
}

export async function updateBlogPost(postId: string, formData: FormData) {
  await getAdminSession();

  const title = (formData.get("title") as string)?.trim();
  const content = (formData.get("content") as string)?.trim();

  if (!title || !content) {
    return { error: "Title and content are required." };
  }

  await prisma.blogPost.update({
    where: { id: postId },
    data: {
      title,
      excerpt: (formData.get("excerpt") as string) || null,
      content,
      category: (formData.get("category") as string) || null,
      coverImage: (formData.get("coverImage") as string) || null,
    },
  });

  revalidatePath("/admin/cms");
  revalidatePath(`/admin/cms/blog/${postId}`);
  revalidatePath("/blog");
  return { success: true };
}

export async function togglePublishBlogPost(postId: string, published: boolean) {
  await getAdminSession();
  await prisma.blogPost.update({
    where: { id: postId },
    data: { published, publishedAt: published ? new Date() : null },
  });
  revalidatePath("/admin/cms");
  revalidatePath("/blog");
  return { success: true };
}

export async function deleteBlogPost(postId: string) {
  await getAdminSession();
  await prisma.blogPost.delete({ where: { id: postId } });
  revalidatePath("/admin/cms");
  revalidatePath("/blog");
  return { success: true };
}

export async function createTestimonial(formData: FormData) {
  await getAdminSession();

  const name = (formData.get("name") as string)?.trim();
  const quote = (formData.get("quote") as string)?.trim();

  if (!name || !quote) {
    return { error: "Name and quote are required." };
  }

  await prisma.testimonial.create({
    data: {
      name,
      quote,
      company: (formData.get("company") as string) || null,
      rating: Number(formData.get("rating") || 5),
      featured: formData.get("featured") === "on",
    },
  });

  revalidatePath("/admin/cms");
  revalidatePath("/");
  return { success: true };
}

export async function deleteTestimonial(id: string) {
  await getAdminSession();
  await prisma.testimonial.delete({ where: { id } });
  revalidatePath("/admin/cms");
  revalidatePath("/");
  return { success: true };
}

export async function createPortfolioProject(formData: FormData) {
  await getAdminSession();

  const title = (formData.get("title") as string)?.trim();
  const category = (formData.get("category") as string) || "residential";
  const heroImage = (formData.get("heroImage") as string)?.trim();
  const description = (formData.get("description") as string)?.trim();

  if (!title || !heroImage || !description) {
    return { error: "Title, hero image URL, and description are required." };
  }

  const project = await prisma.portfolioProject.create({
    data: {
      title,
      slug: slugify(title),
      category,
      heroImage,
      description,
      gallery: [],
      materialsUsed: [],
      timeline: (formData.get("timeline") as string) || null,
      budget: formData.get("budget") ? Number(formData.get("budget")) : null,
      clientQuote: (formData.get("clientQuote") as string) || null,
    },
  });

  revalidatePath("/admin/cms");
  revalidatePath("/portfolio");
  redirect(`/admin/cms/portfolio/${project.id}`);
}

export async function updatePortfolioProject(id: string, formData: FormData) {
  await getAdminSession();

  const title = (formData.get("title") as string)?.trim();
  const heroImage = (formData.get("heroImage") as string)?.trim();
  const description = (formData.get("description") as string)?.trim();

  if (!title || !heroImage || !description) {
    return { error: "Title, hero image URL, and description are required." };
  }

  await prisma.portfolioProject.update({
    where: { id },
    data: {
      title,
      category: (formData.get("category") as string) || "residential",
      heroImage,
      description,
      timeline: (formData.get("timeline") as string) || null,
      budget: formData.get("budget") ? Number(formData.get("budget")) : null,
      clientQuote: (formData.get("clientQuote") as string) || null,
    },
  });

  revalidatePath("/admin/cms");
  revalidatePath(`/admin/cms/portfolio/${id}`);
  revalidatePath("/portfolio");
  return { success: true };
}

export async function deletePortfolioProject(id: string) {
  await getAdminSession();
  await prisma.portfolioProject.delete({ where: { id } });
  revalidatePath("/admin/cms");
  revalidatePath("/portfolio");
  return { success: true };
}
