CREATE TABLE "business_hours" (
	"weekday" integer PRIMARY KEY NOT NULL,
	"open" boolean DEFAULT false NOT NULL,
	"opens" text,
	"closes" text
);
