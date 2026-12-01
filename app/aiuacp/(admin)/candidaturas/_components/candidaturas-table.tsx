"use client";

import DataTable from "@/components/data-table";
import { createColumns } from "./columns";
import type { IAiuacpCandidatura } from "@/services/candidaturas-aiuacp";

interface Props {
  dados: IAiuacpCandidatura[];
  isDev: boolean;
}

export function CandidaturasTable({ dados, isDev }: Props) {
  const cols = createColumns(isDev);
  return (
    <DataTable
      columns={cols}
      data={dados}
      getRowClassName={(row) => row.oculto ? "opacity-50" : ""}
    />
  );
}
