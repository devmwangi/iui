import { randomBytes } from "node:crypto";
import { Module } from "@nestjs/common";
import { ControlPlaneController } from "./control-plane/control-plane.controller.js";
import { ControlPlaneService } from "./control-plane/control-plane.service.js";
import {
  CONTROL_PLANE_SERVICE,
  EMBED_JWT_SECRET,
  EmbedsController,
} from "./embeds/embeds.controller.js";
import { HealthController } from "./health/health.controller.js";
import {
  RUNTIME_SERVICES,
  RuntimeController,
  createDefaultRuntimeServices,
} from "./runtime/runtime.controller.js";
import { KeyringCipher } from "./security/crypto.js";

const devJwtSecret = process.env.IUI_EMBED_JWT_SECRET ?? "dev-only-secret-change-me-32b";
const devEncryptionKey = process.env.IUI_ENCRYPTION_KEY_V1 ?? randomBytes(32).toString("base64");

@Module({
  controllers: [HealthController, ControlPlaneController, EmbedsController, RuntimeController],
  providers: [
    {
      provide: EMBED_JWT_SECRET,
      useValue: devJwtSecret,
    },
    {
      provide: CONTROL_PLANE_SERVICE,
      useFactory: () => new ControlPlaneService(new KeyringCipher("v1", { v1: devEncryptionKey })),
    },
    {
      provide: RUNTIME_SERVICES,
      useFactory: () => createDefaultRuntimeServices(devJwtSecret),
    },
  ],
})
export class AppModule {}
