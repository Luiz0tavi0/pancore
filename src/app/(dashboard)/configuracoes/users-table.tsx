"use client";

import { useEffect, useState } from "react";
import { Edit, Trash, Shield, Loader2 } from "lucide-react";
import { Notice } from "@/components/shared/feedback";
import { listAllUsers, updateUserAdmin, deleteUserAdmin, createUserAdmin } from "@/server/actions/admin-user-actions";

interface UserRow {
  id: string;
  nome: string;
  role: "administrador" | "vendedor";
  whatsapp: string | null;
  base_id: string | null;
  created_at: string;
}

/* Server component passes initial data via props */
interface UsersTableProps {
  usersResult: 
    | { status: "success"; data: UserRow[] }
    | { status: "error"; message: string }
    | { status: "forbidden"; message: string };
  currentUserId: string;
}

export function UsersTable({ usersResult, currentUserId }: UsersTableProps) {
  /* State to track form actions */
  const [users, setUsersState] = useState<Array<UserRow> | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [createFormOpen, setCreateFormOpen] = useState(false);
  const [createFormData, setCreateFormData] = useState({
    nome: "",
    role: "vendedor" as "administrador" | "vendedor",
    whatsapp: "",
    base_id: null as string | null,
  });

  /* Initialize from server result */
  useEffect(() => {
    if (usersResult.status === "success") {
      setUsersState(usersResult.data);
    } else if (usersResult.status === "forbidden") {
      console.error("Forbidden:", usersResult.message);
    } else if (usersResult.status === "error") {
      console.error("Error:", usersResult.message);
    }
  }, [usersResult]);

  if (!users) {
    return null; /* Parent will show loading/error */
  }

  if (!users.length) {
    return (
      <div className="flex min-h-64 flex-col items-center justify-center text-muted">
        <p>Nenhum usuário encontrado.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-full">
        <thead>
          <tr className="border-b border-border">
            <th className="text-left text-xs font-medium text-muted uppercase tracking-wider p-3">Nome</th>
            <th className="text-left text-xs font-medium text-muted uppercase tracking-wider p-3">Papel</th>
            <th className="text-left text-xs font-medium text-muted uppercase tracking-wider p-3">Base</th>
            <th className="text-left text-xs font-medium text-muted uppercase tracking-wider p-3">WhatsApp</th>
            <th className="text-left text-xs font-medium text-muted uppercase tracking-wider p-3">Criado em</th>
            <th className="text-left text-xs font-medium text-muted uppercase tracking-wider p-3">Ações</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {users.map((user) => (
            <tr key={user.id} className="hover:bg-gray-50">
              <td className="p-3 font-medium">{user.nome}</td>
              <td className="p-3">
                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  user.role === "administrador" 
                    ? "bg-purple-100 text-purple-800" 
                    : "bg-blue-100 text-blue-800"
                }`}>
                  {user.role}
                </span>
              </td>
              <td className="p-3 text-sm text-muted">{user.base_id ? "associada" : "nenhuma"}</td>
              <td className="p-3 text-sm">{user.whatsapp || "Não informado"}</td>
              <td className="p-3 text-sm text-muted">{user.created_at}</td>
              <td className="p-3">
                <div className="flex items-center gap-2">
                  {user.id !== currentUserId && user.role !== "administrador" ? (
                    <button 
                      onClick={() => setDeleteId(user.id)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-red-600 hover:text-red-800 transition-colors"
                      title="Excluir usuário"
                    >
                      <Trash className="h-3 w-3" /> Excluir
                    </button>
                  ) : user.role === "administrador" ? (
                    <span className="text-xs text-muted/50" title="Não é permitido excluir administrador">
                      <Shield className="inline h-3 w-3 mr-1 rounded-full bg-gray-200" /> Protegido
                    </span>
                  ) : (
                    <span className="text-xs text-muted/50" title="Não é permitido editar própria conta">
                      <Shield className="inline h-3 w-3 mr-1 rounded-full bg-gray-200" /> Própria conta
                    </span>
                  )}

                  {user.id !== currentUserId && user.role !== "administrador" ? (
                    <button 
                      onClick={() => window.alert("Editar: implementar modal")}
                      className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-institutional hover:text-institutional/80 transition-colors"
                      title="Editar usuário"
                    >
                      <Edit className="h-3 w-3" /> Editar
                    </button>
                  ) : (
                    <span className="text-xs text-muted/50">Permitido</span>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
