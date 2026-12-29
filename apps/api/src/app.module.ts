import { randomBytes } from "node:crypto";
import { Module } from "@nestjs/common";
import { loadEnv } from "./config/env.js";
import { ControlPlaneController } from "./control-plane/control-plane.controller.js";
import { ControlPlaneService } from "./control-plane/control-plane.service.js";
import { PostgresControlPlaneService } from "./control-plane/postgres-control-plane.service.js";
import { createDatabase } from "./db/client.js";
import {
  CONTROL_PLANE_SERVICE,
  EMBED_JWT_SECRET,
  EmbedsController,
} from "./embeds/embeds.controller.js";
import { HealthController } from "./health/health.controller.js";
import { AuthGuard, IUI_AUTH } from "./identity/auth.guard.js";
import { createAuth } from "./identity/auth.js";
import {
  RUNTIME_SERVICES,
  RuntimeController,
  createDefaultRuntimeServices,
} from "./runtime/runtime.controller.js";
import { KeyringCipher } from "./security/crypto.js";

const isProd = process.env.NODE_ENV === "production";
const env = isProd ? loadEnv() : undefined;
const dbHandle = process.env.DATABASE_URL ? createDatabase(process.env.DATABASE_URL) : undefined;

const jwtSecret =
  env?.IUI_EMBED_JWT_SECRET ?? process.env.IUI_EMBED_JWT_SECRET ?? "dev-only-secret-change-me-32b";
const encryptionKey =
  env?.IUI_ENCRYPTION_KEY_V1 ??
  process.env.IUI_ENCRYPTION_KEY_V1 ??
  randomBytes(32).toString("base64");

@Module({
  controllers: [HealthController, ControlPlaneController, EmbedsController, RuntimeController],
  providers: [
    AuthGuard,
    {
      provide: EMBED_JWT_SECRET,
      useValue: jwtSecret,
    },
    {
      provide: IUI_AUTH,
      useFactory: () => {
        if (!dbHandle || !env) {
          return undefined;
        }
        return createAuth(dbHandle.db, env);
      },
    },
    {
      provide: CONTROL_PLANE_SERVICE,
      useFactory: () => {
        const cipher = new KeyringCipher("v1", { v1: encryptionKey });
        if (dbHandle) {
          return new PostgresControlPlaneService(dbHandle.db, cipher);
        }
        if (isProd) {
          throw new Error("DATABASE_URL is required in production");
        }
        return new ControlPlaneService(cipher);
      },
    },
    {
      provide: RUNTIME_SERVICES,
      useFactory: () => createDefaultRuntimeServices(jwtSecret),
    },
  ],
})
export class AppModule {}
