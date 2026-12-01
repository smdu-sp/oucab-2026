"use client";

import DataTable from "@/components/data-table";
import { createColumns } from "./columns";
import type { IAiuacpEleitor } from "@/services/candidaturas-aiuacp";

interface Props {
  dados: IAiuacpEleitor[];
  isDev: boolean;
}

export function EleitoresTable({ dados, isDev }: Props) {
  const cols = createColumns(isDev);
  return (
    <DataTable
      columns={cols}
      data={dados}
      getRowClassName={(row) => row.oculto ? "opacity-50" : ""}
    />
  );
}
