import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261222141900 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "tenant_member" drop constraint if exists "tenant_member_tenant_id_principal_id_unique";`);
    this.addSql(`alter table if exists "tenant_domain" drop constraint if exists "tenant_domain_hostname_unique";`);
    this.addSql(`alter table if exists "store_profile" drop constraint if exists "store_profile_tenant_id_unique";`);
    this.addSql(`alter table if exists "tenant" drop constraint if exists "tenant_slug_unique";`);
    this.addSql(`create table if not exists "tenant" ("id" text not null, "slug" text not null, "display_name" text not null, "status" text check ("status" in ('pending', 'active', 'suspended', 'closed')) not null, "suspended_at" timestamptz null, "suspension_reason" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "tenant_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_tenant_deleted_at" ON "tenant" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_tenant_slug_unique" ON "tenant" ("slug") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_tenant_status" ON "tenant" ("status") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "store_profile" ("id" text not null, "display_name" text not null, "description" text null, "logo_url" text null, "support_email" text null, "support_phone" text null, "tenant_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "store_profile_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_store_profile_tenant_id_unique" ON "store_profile" ("tenant_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_store_profile_deleted_at" ON "store_profile" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "tenant_domain" ("id" text not null, "hostname" text not null, "type" text check ("type" in ('platform_subdomain', 'custom')) not null, "status" text check ("status" in ('active', 'inactive')) not null, "verification_status" text check ("verification_status" in ('pending', 'verified', 'failed')) not null, "verified_at" timestamptz null, "canonical_redirect_target" text null, "tenant_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "tenant_domain_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_tenant_domain_tenant_id" ON "tenant_domain" ("tenant_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_tenant_domain_deleted_at" ON "tenant_domain" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_tenant_domain_hostname_unique" ON "tenant_domain" ("hostname") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_tenant_domain_tenant_id_status" ON "tenant_domain" ("tenant_id", "status") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "tenant_member" ("id" text not null, "principal_id" text not null, "role" text check ("role" in ('owner', 'admin', 'manager', 'editor', 'support')) not null, "status" text check ("status" in ('invited', 'active', 'revoked')) not null, "invited_at" timestamptz null, "revoked_at" timestamptz null, "tenant_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "tenant_member_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_tenant_member_tenant_id" ON "tenant_member" ("tenant_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_tenant_member_deleted_at" ON "tenant_member" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_tenant_member_tenant_id_principal_id_unique" ON "tenant_member" ("tenant_id", "principal_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_tenant_member_tenant_id_status" ON "tenant_member" ("tenant_id", "status") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "store_profile" add constraint "store_profile_tenant_id_foreign" foreign key ("tenant_id") references "tenant" ("id") on update cascade;`);

    this.addSql(`alter table if exists "tenant_domain" add constraint "tenant_domain_tenant_id_foreign" foreign key ("tenant_id") references "tenant" ("id") on update cascade;`);

    this.addSql(`alter table if exists "tenant_member" add constraint "tenant_member_tenant_id_foreign" foreign key ("tenant_id") references "tenant" ("id") on update cascade;`);

    this.addSql(`ALTER TABLE "tenant" ENABLE ROW LEVEL SECURITY;`);
    this.addSql(`ALTER TABLE "tenant" FORCE ROW LEVEL SECURITY;`);
    this.addSql(`CREATE POLICY "tenant_scope" ON "tenant" FOR ALL USING (current_setting('app.platform_access', true) = 'true' OR "id" = NULLIF(current_setting('app.tenant_id', true), '')) WITH CHECK (current_setting('app.platform_access', true) = 'true' OR "id" = NULLIF(current_setting('app.tenant_id', true), ''));`);

    this.addSql(`ALTER TABLE "tenant_member" ENABLE ROW LEVEL SECURITY;`);
    this.addSql(`ALTER TABLE "tenant_member" FORCE ROW LEVEL SECURITY;`);
    this.addSql(`CREATE POLICY "tenant_member_scope" ON "tenant_member" FOR ALL USING (current_setting('app.platform_access', true) = 'true' OR "tenant_id" = NULLIF(current_setting('app.tenant_id', true), '')) WITH CHECK (current_setting('app.platform_access', true) = 'true' OR "tenant_id" = NULLIF(current_setting('app.tenant_id', true), ''));`);

    this.addSql(`ALTER TABLE "tenant_domain" ENABLE ROW LEVEL SECURITY;`);
    this.addSql(`ALTER TABLE "tenant_domain" FORCE ROW LEVEL SECURITY;`);
    this.addSql(`CREATE POLICY "tenant_domain_scope" ON "tenant_domain" FOR ALL USING (current_setting('app.platform_access', true) = 'true' OR "tenant_id" = NULLIF(current_setting('app.tenant_id', true), '')) WITH CHECK (current_setting('app.platform_access', true) = 'true' OR "tenant_id" = NULLIF(current_setting('app.tenant_id', true), ''));`);
    this.addSql(`CREATE POLICY "tenant_domain_host_lookup" ON "tenant_domain" FOR SELECT USING ("status" = 'active' AND "verification_status" = 'verified' AND "hostname" = NULLIF(current_setting('app.request_host', true), ''));`);

    this.addSql(`ALTER TABLE "store_profile" ENABLE ROW LEVEL SECURITY;`);
    this.addSql(`ALTER TABLE "store_profile" FORCE ROW LEVEL SECURITY;`);
    this.addSql(`CREATE POLICY "store_profile_scope" ON "store_profile" FOR ALL USING (current_setting('app.platform_access', true) = 'true' OR "tenant_id" = NULLIF(current_setting('app.tenant_id', true), '')) WITH CHECK (current_setting('app.platform_access', true) = 'true' OR "tenant_id" = NULLIF(current_setting('app.tenant_id', true), ''));`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "store_profile" drop constraint if exists "store_profile_tenant_id_foreign";`);

    this.addSql(`alter table if exists "tenant_domain" drop constraint if exists "tenant_domain_tenant_id_foreign";`);

    this.addSql(`alter table if exists "tenant_member" drop constraint if exists "tenant_member_tenant_id_foreign";`);

    this.addSql(`drop table if exists "tenant" cascade;`);

    this.addSql(`drop table if exists "store_profile" cascade;`);

    this.addSql(`drop table if exists "tenant_domain" cascade;`);

    this.addSql(`drop table if exists "tenant_member" cascade;`);
  }

}
