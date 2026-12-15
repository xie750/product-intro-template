CREATE TABLE forma_usage (bucket TEXT PRIMARY KEY NOT NULL, hits INTEGER NOT NULL, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX forma_expiry ON forma_usage (expires);
