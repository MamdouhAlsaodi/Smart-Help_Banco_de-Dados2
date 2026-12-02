-- Index supporting status-filtered lists ordered by creation time.
CREATE INDEX "Chamado_status_criadoEm_idx" ON "Chamado"("status", "criadoEm");
