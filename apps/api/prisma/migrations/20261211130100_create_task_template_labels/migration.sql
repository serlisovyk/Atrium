-- CreateTable
CREATE TABLE "task_template_labels" (
    "template_id" UUID NOT NULL,
    "label_id" UUID NOT NULL,

    CONSTRAINT "task_template_labels_pkey" PRIMARY KEY ("template_id","label_id")
);

-- CreateIndex
CREATE INDEX "task_template_labels_label_id_idx" ON "task_template_labels"("label_id");

-- AddForeignKey
ALTER TABLE "task_template_labels" ADD CONSTRAINT "task_template_labels_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "task_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_template_labels" ADD CONSTRAINT "task_template_labels_label_id_fkey" FOREIGN KEY ("label_id") REFERENCES "labels"("id") ON DELETE CASCADE ON UPDATE CASCADE;
