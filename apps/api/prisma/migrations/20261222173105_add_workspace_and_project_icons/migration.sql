-- AlterTable
ALTER TABLE "projects" ADD COLUMN     "icon_file_id" UUID;

-- AlterTable
ALTER TABLE "workspaces" ADD COLUMN     "icon_file_id" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "projects_icon_file_id_key" ON "projects"("icon_file_id");

-- CreateIndex
CREATE UNIQUE INDEX "workspaces_icon_file_id_key" ON "workspaces"("icon_file_id");

-- AddForeignKey
ALTER TABLE "projects" ADD CONSTRAINT "projects_icon_file_id_fkey" FOREIGN KEY ("icon_file_id") REFERENCES "files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workspaces" ADD CONSTRAINT "workspaces_icon_file_id_fkey" FOREIGN KEY ("icon_file_id") REFERENCES "files"("id") ON DELETE SET NULL ON UPDATE CASCADE;
