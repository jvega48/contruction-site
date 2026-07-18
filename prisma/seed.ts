import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding database...");

  const admin = await prisma.user.create({
    data: { email: "admin@ubicesconstruction.com", fullName: "Marcus Ubices", role: "ADMINISTRATOR" },
  });
  const officeManager = await prisma.user.create({
    data: { email: "elena@ubicesconstruction.com", fullName: "Elena Torres", role: "OFFICE_MANAGER" },
  });
  const pm1 = await prisma.user.create({
    data: { email: "james@ubicesconstruction.com", fullName: "James Okafor", role: "PROJECT_MANAGER" },
  });
  const pm2 = await prisma.user.create({
    data: { email: "priya@ubicesconstruction.com", fullName: "Priya Nair", role: "PROJECT_MANAGER" },
  });
  const estimator = await prisma.user.create({
    data: { email: "tom@ubicesconstruction.com", fullName: "Tom Reilly", role: "ESTIMATOR" },
  });
  const foreman1 = await prisma.user.create({
    data: { email: "carlos@ubicesconstruction.com", fullName: "Carlos Mendez", role: "FOREMAN" },
  });
  const employee1 = await prisma.user.create({
    data: { email: "sam@ubicesconstruction.com", fullName: "Sam Whitfield", role: "EMPLOYEE" },
  });
  const employee2 = await prisma.user.create({
    data: { email: "dana@ubicesconstruction.com", fullName: "Dana Kowalski", role: "EMPLOYEE" },
  });

  const foremanEmployee = await prisma.employee.create({
    data: { userId: foreman1.id, title: "Framing Foreman", hourlyRate: 42, hireDate: new Date("2018-03-01") },
  });
  const employee1Record = await prisma.employee.create({
    data: { userId: employee1.id, title: "Electrician", hourlyRate: 34, hireDate: new Date("2021-06-15") },
  });
  const employee2Record = await prisma.employee.create({
    data: { userId: employee2.id, title: "Carpenter", hourlyRate: 30, hireDate: new Date("2022-09-01") },
  });

  const clientUser1 = await prisma.user.create({
    data: { email: "sarah.mitchell@example.com", fullName: "Sarah Mitchell", role: "CLIENT" },
  });
  const clientUser2 = await prisma.user.create({
    data: { email: "david.chen@example.com", fullName: "David Chen", role: "CLIENT" },
  });

  const client1 = await prisma.client.create({
    data: {
      userId: clientUser1.id,
      companyName: "Mitchell & Co. Law",
      contactName: "Sarah Mitchell",
      email: clientUser1.email,
      phone: "555-201-3344",
      address: "500 17th St, Denver, CO",
      stage: "WON",
    },
  });
  const client2 = await prisma.client.create({
    data: {
      userId: clientUser2.id,
      contactName: "David Chen",
      email: clientUser2.email,
      phone: "555-822-9910",
      address: "88 Aspen Ridge Dr, Boulder, CO",
      stage: "WON",
    },
  });
  const leadClient = await prisma.client.create({
    data: {
      companyName: "Riverside Logistics",
      contactName: "Maria Lopez",
      email: "maria.lopez@riversidelogistics.example.com",
      phone: "555-410-2200",
      address: "1200 Riverside Pkwy, Aurora, CO",
      stage: "NEGOTIATION",
      source: "Referral",
    },
  });

  await prisma.crmActivity.createMany({
    data: [
      { clientId: leadClient.id, userId: officeManager.id, type: "call", notes: "Initial discovery call about warehouse retrofit." },
      { clientId: leadClient.id, userId: estimator.id, type: "meeting", notes: "Site walkthrough, scoped electrical + HVAC work." },
      { clientId: client1.id, userId: pm1.id, type: "email", notes: "Sent finish schedule for office build-out." },
    ],
  });

  const project1 = await prisma.project.create({
    data: {
      name: "Skyline Corporate Office",
      description: "Full office build-out including electrical, HVAC, and finish carpentry.",
      clientId: client1.id,
      managerId: pm1.id,
      status: "ACTIVE",
      budget: 2_400_000,
      spent: 1_150_000,
      startDate: new Date("2026-02-01"),
      endDate: new Date("2026-10-01"),
      address: "500 17th St, Denver, CO",
    },
  });
  const project2 = await prisma.project.create({
    data: {
      name: "Aspen Ridge Custom Home",
      description: "Ground-up 4,200 sq ft custom home.",
      clientId: client2.id,
      managerId: pm2.id,
      status: "ACTIVE",
      budget: 1_100_000,
      spent: 410_000,
      startDate: new Date("2026-01-15"),
      endDate: new Date("2026-11-15"),
      address: "88 Aspen Ridge Dr, Boulder, CO",
    },
  });
  const project3 = await prisma.project.create({
    data: {
      name: "Maple Street Kitchen Remodel",
      description: "Full kitchen remodel with custom cabinetry.",
      clientId: client1.id,
      managerId: pm1.id,
      status: "COMPLETED",
      budget: 120_000,
      spent: 118_500,
      startDate: new Date("2025-11-01"),
      endDate: new Date("2025-12-20"),
      address: "1420 Maple St, Denver, CO",
    },
  });

  await prisma.task.createMany({
    data: [
      { projectId: project1.id, title: "Rough-in electrical", status: "DONE", assigneeId: employee1.id, order: 1 },
      { projectId: project1.id, title: "HVAC ductwork installation", status: "IN_PROGRESS", assigneeId: employee1.id, order: 2 },
      { projectId: project1.id, title: "Drywall and paint", status: "TODO", order: 3 },
      { projectId: project2.id, title: "Foundation pour", status: "DONE", assigneeId: foreman1.id, order: 1 },
      { projectId: project2.id, title: "Framing", status: "IN_PROGRESS", assigneeId: foreman1.id, order: 2 },
      { projectId: project2.id, title: "Roofing", status: "TODO", order: 3 },
    ],
  });

  await prisma.dailyLog.createMany({
    data: [
      { projectId: project1.id, authorId: pm1.id, weather: "Clear, 68°F", notes: "Electrical rough-in 80% complete. No safety incidents." },
      { projectId: project2.id, authorId: pm2.id, weather: "Overcast, 52°F", notes: "Framing crew on site, second floor joists set." },
    ],
  });

  await prisma.changeOrder.createMany({
    data: [
      { projectId: project1.id, description: "Additional data drops for conference rooms", amount: 8500, approved: true },
      { projectId: project2.id, description: "Upgrade to standing seam metal roof", amount: 22000, approved: false },
    ],
  });

  const estimate1 = await prisma.estimate.create({
    data: {
      number: "EST-1001",
      clientId: client2.id,
      projectId: project2.id,
      status: "APPROVED",
      lineItems: [
        { description: "Foundation & site work", quantity: 1, unitPrice: 180000 },
        { description: "Framing labor & materials", quantity: 1, unitPrice: 210000 },
        { description: "Roofing", quantity: 1, unitPrice: 65000 },
      ],
      laborCost: 260000,
      materialCost: 175000,
      equipmentCost: 20000,
      taxRate: 4.5,
      discount: 0,
      marginPct: 15,
      total: 455000,
    },
  });
  const estimate2 = await prisma.estimate.create({
    data: {
      number: "EST-1002",
      clientId: leadClient.id,
      status: "SENT",
      lineItems: [
        { description: "Electrical retrofit", quantity: 1, unitPrice: 145000 },
        { description: "HVAC replacement", quantity: 1, unitPrice: 210000 },
      ],
      laborCost: 210000,
      materialCost: 120000,
      equipmentCost: 15000,
      taxRate: 4.5,
      discount: 5000,
      marginPct: 12,
      total: 350000,
      notes: "Valid for 30 days from send date.",
    },
  });

  const invoice1 = await prisma.invoice.create({
    data: {
      number: "INV-2001",
      clientId: client1.id,
      projectId: project1.id,
      type: "PROGRESS",
      status: "PARTIAL",
      lineItems: [
        { description: "Electrical rough-in", quantity: 1, unitPrice: 145000 },
        { description: "Project management fee", quantity: 1, unitPrice: 12000 },
      ],
      subtotal: 157000,
      taxAmount: 7065,
      discount: 0,
      total: 164065,
      amountPaid: 100000,
      dueDate: new Date("2026-08-15"),
    },
  });
  const invoice2 = await prisma.invoice.create({
    data: {
      number: "INV-2002",
      clientId: client2.id,
      projectId: project2.id,
      estimateId: estimate1.id,
      type: "DEPOSIT",
      status: "PAID",
      lineItems: [{ description: "Deposit — 20% of contract value", quantity: 1, unitPrice: 91000 }],
      subtotal: 91000,
      taxAmount: 4095,
      discount: 0,
      total: 95095,
      amountPaid: 95095,
      dueDate: new Date("2026-02-01"),
    },
  });
  const invoice3 = await prisma.invoice.create({
    data: {
      number: "INV-2003",
      clientId: client1.id,
      projectId: project3.id,
      type: "FINAL",
      status: "OVERDUE",
      lineItems: [{ description: "Final balance — kitchen remodel", quantity: 1, unitPrice: 15000 }],
      subtotal: 15000,
      taxAmount: 675,
      discount: 0,
      total: 15675,
      amountPaid: 0,
      dueDate: new Date("2026-06-01"),
    },
  });

  await prisma.payment.createMany({
    data: [
      { invoiceId: invoice1.id, amount: 100000, method: "ACH", reference: "ACH-88213" },
      { invoiceId: invoice2.id, amount: 95095, method: "STRIPE", reference: "pi_demo_123" },
    ],
  });

  await prisma.equipment.createMany({
    data: [
      { name: "Ford F-350 Flatbed", type: "VEHICLE", serialNumber: "VIN-9928374", status: "in_use" },
      { name: "CAT 305 Mini Excavator", type: "HEAVY_EQUIPMENT", serialNumber: "CAT-305-0042", status: "available", nextServiceAt: new Date("2026-09-01") },
      { name: "DeWalt Table Saw", type: "TOOL", serialNumber: "DW-77213", status: "available" },
      { name: "Bosch Rotary Laser Level", type: "TOOL", serialNumber: "BSH-44120", status: "in_use" },
    ],
  });

  await prisma.material.createMany({
    data: [
      { name: "2x4 Framing Lumber", unit: "board", unitCost: 6.5, quantity: 1200, reorderLevel: 300, supplier: "Denver Lumber Co." },
      { name: "1/2\" Drywall Sheet", unit: "sheet", unitCost: 14, quantity: 80, reorderLevel: 50, supplier: "ProBuild Supply" },
      { name: "Copper Wire 12 AWG", unit: "ft", unitCost: 0.85, quantity: 4500, reorderLevel: 1000, supplier: "Mountain Electrical Supply" },
      { name: "Concrete Mix (80lb bag)", unit: "bag", unitCost: 5.25, quantity: 40, reorderLevel: 60, supplier: "Denver Lumber Co." },
      { name: "Asphalt Shingles (bundle)", unit: "bundle", unitCost: 32, quantity: 150, reorderLevel: 40, supplier: "RoofPro Distributors" },
    ],
  });

  await prisma.schedule.createMany({
    data: [
      {
        projectId: project1.id,
        employeeId: employee1Record.id,
        startsAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 2),
        endsAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 2 + 1000 * 60 * 60 * 8),
        notes: "HVAC ductwork continuation",
      },
      {
        projectId: project2.id,
        employeeId: foremanEmployee.id,
        startsAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 4),
        endsAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 4 + 1000 * 60 * 60 * 9),
        notes: "Framing inspection walkthrough",
      },
      {
        projectId: project2.id,
        employeeId: employee2Record.id,
        startsAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5),
        endsAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5 + 1000 * 60 * 60 * 8),
        notes: "Interior framing — completed",
      },
    ],
  });

  await prisma.timeEntry.createMany({
    data: [
      {
        employeeId: employee1Record.id,
        userId: employee1.id,
        clockIn: new Date(Date.now() - 1000 * 60 * 60 * 9),
        clockOut: new Date(Date.now() - 1000 * 60 * 60 * 1),
      },
      {
        employeeId: foremanEmployee.id,
        userId: foreman1.id,
        clockIn: new Date(Date.now() - 1000 * 60 * 60 * 8),
        clockOut: new Date(Date.now() - 1000 * 60 * 60 * 0.5),
      },
    ],
  });

  await prisma.document.createMany({
    data: [
      { name: "Master Services Agreement.pdf", category: "contract", url: "https://example.com/docs/msa.pdf", clientId: client1.id },
      { name: "Aspen Ridge Site Plan.pdf", category: "blueprint", url: "https://example.com/docs/site-plan.pdf", projectId: project2.id },
      { name: "Electrical Permit.pdf", category: "permit", url: "https://example.com/docs/permit.pdf", projectId: project1.id },
    ],
  });

  await prisma.message.createMany({
    data: [
      { senderId: pm1.id, clientId: client1.id, body: "Electrical rough-in is ahead of schedule — great progress this week." },
      { senderId: clientUser1.id, clientId: client1.id, body: "That's great to hear, thank you for the update!" },
    ],
  });

  await prisma.serviceRequest.createMany({
    data: [
      {
        clientId: client1.id,
        projectId: project3.id,
        type: "WARRANTY",
        subject: "Cabinet door misaligned",
        description: "One of the upper cabinet doors in the kitchen remodel isn't closing flush.",
        status: "OPEN",
      },
    ],
  });

  await prisma.notification.createMany({
    data: [
      { userId: clientUser1.id, title: "Invoice INV-2003 is overdue", body: "Please review and submit payment." },
      { userId: pm1.id, title: "New change order pending approval", body: "Skyline Corporate Office — data drop change order." },
    ],
  });

  await prisma.testimonial.createMany({
    data: [
      { name: "Sarah Mitchell", company: "Mitchell & Co. Law", quote: "Ubices Construction rebuilt our office space on time and under budget.", rating: 5, featured: true },
      { name: "David Chen", company: "Homeowner, Aspen Ridge", quote: "Our custom home came out better than we imagined.", rating: 5, featured: true },
      { name: "Maria Lopez", company: "Riverside Logistics", quote: "Best general contractor we've worked with on warehouse retrofits.", rating: 5, featured: false },
    ],
  });

  await prisma.portfolioProject.createMany({
    data: [
      {
        title: "Skyline Corporate Office",
        slug: "skyline-corporate-office",
        category: "commercial",
        heroImage: "https://example.com/images/skyline-hero.jpg",
        gallery: [],
        description: "Full office build-out for a growing law firm in downtown Denver.",
        budget: 2400000,
        timeline: "8 months",
        materialsUsed: ["Steel framing", "Glass partition walls", "LED lighting"],
        clientQuote: "Communication was excellent from day one.",
      },
      {
        title: "Aspen Ridge Custom Home",
        slug: "aspen-ridge-custom-home",
        category: "residential",
        heroImage: "https://example.com/images/aspen-hero.jpg",
        gallery: [],
        description: "Ground-up 4,200 sq ft custom home in Boulder, CO.",
        budget: 1100000,
        timeline: "10 months",
        materialsUsed: ["Douglas fir framing", "Standing seam metal roof", "Reclaimed wood accents"],
      },
    ],
  });

  await prisma.blogPost.createMany({
    data: [
      {
        title: "5 Signs It's Time to Remodel Your Kitchen",
        slug: "5-signs-time-to-remodel-kitchen",
        excerpt: "From outdated layouts to failing appliances, here's how to know when a remodel makes sense.",
        content: "Full article content goes here.",
        category: "Remodeling",
        tags: ["kitchen", "remodeling"],
        published: true,
        publishedAt: new Date("2026-06-12"),
      },
      {
        title: "How to Budget for a Commercial Build-Out",
        slug: "how-to-budget-commercial-build-out",
        excerpt: "A practical breakdown of costs to expect when planning a retail or office build-out.",
        content: "Full article content goes here.",
        category: "Commercial",
        tags: ["commercial", "budgeting"],
        published: true,
        publishedAt: new Date("2026-05-28"),
      },
    ],
  });

  await prisma.setting.createMany({
    data: [
      { key: "company.taxRate", value: 4.5 },
      { key: "company.name", value: "Ubices Construction" },
    ],
  });

  await prisma.safetyChecklist.create({
    data: {
      projectId: project2.id,
      employeeId: foremanEmployee.id,
      items: [
        { label: "hardHatWorn", checked: true },
        { label: "eyeProtectionWorn", checked: true },
        { label: "siteHazardsClear", checked: true },
        { label: "toolsInspected", checked: false },
        { label: "firstAidAccessible", checked: true },
      ],
      notes: "Table saw guard needs replacement before next use.",
    },
  });

  await prisma.timeOffRequest.create({
    data: {
      employeeId: employee2Record.id,
      startDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14),
      endDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 18),
      reason: "Family vacation",
    },
  });

  console.log("Seed complete.");
  console.log({
    users: 10,
    clients: 3,
    projects: 3,
    estimates: 2,
    invoices: 3,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
