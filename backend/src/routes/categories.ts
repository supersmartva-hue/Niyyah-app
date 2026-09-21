import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AuthedRequest, requireAuth } from "../middleware/auth";

export const categoriesRouter = Router();

categoriesRouter.use(requireAuth);

categoriesRouter.get("/", async (req: AuthedRequest, res) => {
  const categories = await prisma.category.findMany({
    where: { OR: [{ isDefault: true }, { userId: req.user!.id }] },
    orderBy: { name: "asc" },
  });
  res.json(categories);
});

categoriesRouter.post("/", async (req: AuthedRequest, res) => {
  const { name } = z.object({ name: z.string().min(1) }).parse(req.body);
  const category = await prisma.category.create({
    data: { name, userId: req.user!.id, isDefault: false },
  });
  res.status(201).json(category);
});

categoriesRouter.delete("/:id", async (req: AuthedRequest, res) => {
  await prisma.category.delete({ where: { id: req.params.id, userId: req.user!.id } });
  res.status(204).send();
});
