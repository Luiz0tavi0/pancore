"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { loadCurrentProfile } from "@/server/services/current-user";

export type UserManagementActionResult = 
  | { status: "success"; data: any }
  | { status: "error"; message: string }
  | { status: "forbidden"; message: string }
  | { status: "blocked"; message: string };

/**
 * List all users (admin only)
 */
export async function listAllUsers(): Promise<UserManagementActionResult> {
  const profile = await loadCurrentProfile();
  
  if (profile.status !== "ready" || profile.profile.role !== "administrador") {
    return { status: "forbidden", message: "Acesso negado. Apenas administradores podem listar usuários." };
  }

  const supabase = await createSupabaseServerClient();
  
  const { data, error } = await supabase.rpc("public.list_all_users");
  
  if (error) {
    console.error("[LIST USERS ERROR]", error);
    return { status: "error", message: "Não foi possível listar usuários." };
  }
  
  return { status: "success", data };
}

/**
 * Update user (admin only, with restrictions)
 * @param targetUserId - The UUID of the user to update
 * @param nome - New name (optional)
 * @param whatsapp - New WhatsApp (optional)  
 * @param role - New role ("administrador" or "vendedor") (optional)
 */
export async function updateUserAdmin(
  targetUserId: string,
  nome: string | null,
  whatsapp: string | null,
  role: "administrador" | "vendedor" | null
): Promise<UserManagementActionResult> {
  const profile = await loadCurrentProfile();
  
  if (profile.status !== "ready" || profile.profile.role !== "administrador") {
    return { status: "forbidden", message: "Acesso negado. Apenas administradores podem atualizar usuários." };
  }

  // Impede admin editar própria conta
  if (targetUserId === profile.userId) {
    return { status: "blocked", message: "Não é permitido editar a própria conta administrativa." };
  }

  const supabase = await createSupabaseServerClient();
  
  const { data, error } = await supabase.rpc("public.admin_update_user", {
    p_target_user_id: targetUserId,
    p_nome: nome,
    p_whatsapp: whatsapp,
    p_role: role,
  });
  
  if (error) {
    console.error("[UPDATE USER ERROR]", error);
    return { status: "error", message: error.message || "Não foi possível atualizar usuário." };
  }
  
  return { status: "success", data };
}

/**
 * Delete user (admin only, with restrictions)
 * @param targetUserId - The UUID of the user to delete
 */
export async function deleteUserAdmin(targetUserId: string): Promise<UserManagementActionResult> {
  const profile = await loadCurrentProfile();
  
  if (profile.status !== "ready" || profile.profile.role !== "administrador") {
    return { status: "forbidden", message: "Acesso negado. Apenas administradores podem excluir usuários." };
  }

  // Impede autoexclusão
  if (targetUserId === profile.userId) {
    return { status: "blocked", message: "Autoexclusão não é permitida em nenhuma circunstância." };
  }

  const supabase = await createSupabaseServerClient();
  
  const { data, error } = await supabase.rpc("public.admin_delete_user", {
    p_target_user_id: targetUserId,
  });
  
  if (error) {
    console.error("[DELETE USER ERROR]", error);
    return { status: "error", message: error.message || "Não foi possível excluir usuário." };
  }
  
  return { status: "success", data };
}

/**
 * Create user via service_role (admin only)
 * Creates user in auth.users and profile via security definer RPC
 * @param email - User email
 * @param password - User password (min 8 chars)  
 * @param nome - User name
 * @param role - User role ("administrador" or "vendedor")
 * @param base_id - Base ID (optional)
 * @param whatsapp - WhatsApp (optional)
 */
export async function createUserAdmin(
  email: string,
  password: string,
  nome: string,
  role: "administrador" | "vendedor",
  base_id: string | null = null,
  whatsapp: string | null = null
): Promise<UserManagementActionResult> {
  const profile = await loadCurrentProfile();
  
  if (profile.status !== "ready" || profile.profile.role !== "administrador") {
    return { status: "forbidden", message: "Acesso negado. Apenas administradores podem criar usuários." };
  }

  const supabase = await createSupabaseServerClient({ writeCookies: false });
  
  // Use admin_create_user_secure which runs as service_role
  const { data, error } = await supabase.rpc("public.admin_create_user_secure", {
    p_email: email,
    p_password: password,
    p_nome: nome,
    p_role: role,
    p_base_id: base_id,
    p_whatsapp: whatsapp,
  });
  
  if (error) {
    console.error("[CREATE USER ERROR]", error);
    return { status: "error", message: error.message || "Não foi possível criar usuário." };
  }
  
  return { status: "success", data };
}
