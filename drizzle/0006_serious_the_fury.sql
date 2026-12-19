CREATE TABLE "brand_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"brief" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guest_checkout_attempts" (
	"id" text PRIMARY KEY NOT NULL,
	"request_snapshot" jsonb NOT NULL,
	"session_id" text,
	"checkout_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "guest_checkout_attempts_session_id_unique" UNIQUE("session_id")
);
--> statement-breakpoint
CREATE TABLE "guest_purchases" (
	"session_id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"payment_intent_id" text NOT NULL,
	"customer_id" text,
	"claimed_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "guest_purchases_payment_intent_id_unique" UNIQUE("payment_intent_id")
);
--> statement-breakpoint
CREATE TABLE "readiness_cache" (
	"domain" text PRIMARY KEY NOT NULL,
	"payload" jsonb,
	"expires_at" timestamp with time zone NOT NULL,
	"lease_until" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "report_shares" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"run_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "request_budgets" (
	"key" text PRIMARY KEY NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "run_workspaces" (
	"run_id" uuid PRIMARY KEY NOT NULL,
	"actions" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"brand_name" text DEFAULT '' NOT NULL,
	"report_note" text DEFAULT '' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "runs" ADD COLUMN "retain_summary" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "runs" ADD COLUMN "evidence_expired_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "runs" ADD COLUMN "summary_snapshot" jsonb;--> statement-breakpoint
ALTER TABLE "runs" ADD COLUMN "review_questions" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "runs" ADD COLUMN "questions_approved_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "runs" ADD COLUMN "expiry_reminder_sent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "report_shares" ADD CONSTRAINT "report_shares_run_id_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "run_workspaces" ADD CONSTRAINT "run_workspaces_run_id_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "brand_profiles_user_name_unique" ON "brand_profiles" USING btree ("user_id","name");--> statement-breakpoint
CREATE INDEX "guest_purchases_email_idx" ON "guest_purchases" USING btree ("email");--> statement-breakpoint
CREATE INDEX "report_shares_run_idx" ON "report_shares" USING btree ("run_id");