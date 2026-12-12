-- CreateTable
CREATE TABLE "task_timers" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "task_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "started_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "task_timers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "task_timers_user_id_key" ON "task_timers"("user_id");

-- CreateIndex
CREATE INDEX "task_timers_task_id_idx" ON "task_timers"("task_id");

-- AddForeignKey
ALTER TABLE "task_timers" ADD CONSTRAINT "task_timers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_timers" ADD CONSTRAINT "task_timers_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;
