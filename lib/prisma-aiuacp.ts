import { PrismaClient } from "./generated/aiuacp";

declare global {
  var prismaAiuacp: PrismaClient | undefined;
}

const globalForPrisma = globalThis as unknown as {
  prismaAiuacp: PrismaClient | undefined;
};

export const dbAiuacp = globalForPrisma.prismaAiuacp || new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prismaAiuacp = dbAiuacp;
