import { Module } from "@nestjs/common";
import { HealthController } from "./health/health.controller.js";
import {
  RUNTIME_SERVICES,
  RuntimeController,
  createDefaultRuntimeServices,
} from "./runtime/runtime.controller.js";

@Module({
  controllers: [HealthController, RuntimeController],
  providers: [
    {
      provide: RUNTIME_SERVICES,
      useFactory: () =>
        createDefaultRuntimeServices(
          process.env.IUI_EMBED_JWT_SECRET ?? "dev-only-secret-change-me-32b",
        ),
    },
  ],
})
export class AppModule {}
