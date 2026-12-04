import { useEffect } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@/auth/authContext"
import { supabase } from "@/lib/supabase"

export const MESSAGE_MAX_LENGTH = 1000
const conversationsKey = (userId: string | undefined) => [
  "conversations",
  userId,
]
const messagesKey = (conversationId: string | undefined) => [
  "messages",
  conversationId,
]

/**
 * The signed-in user's conversations with unread counts. As a seller you see
 * conversations with your store; as a buyer, the ones you started.
 * Refreshes live when any message you can see arrives or is read.
 */
export function useConversations(asSeller: boolean) {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!user) return
    const channel = supabase
      .channel(`conversations-${user.id}-${asSeller ? "seller" : "buyer"}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "messages" },
        () =>
          queryClient.invalidateQueries({
            queryKey: conversationsKey(user.id),
          }),
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [user, asSeller, queryClient])

  return useQuery({
    queryKey: conversationsKey(user?.id),
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_conversations")
      if (error) throw error
      return data
    },
    select: (rows) => rows.filter((row) => row.i_am_seller === asSeller),
  })
}

/** Messages in one conversation, oldest first, delivered live. */
export function useConversationMessages(conversationId: string | undefined) {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!conversationId) return
    const channel = supabase
      .channel(`messages-${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        () =>
          queryClient.invalidateQueries({
            queryKey: messagesKey(conversationId),
          }),
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [conversationId, queryClient])

  return useQuery({
    queryKey: messagesKey(conversationId),
    enabled: Boolean(conversationId),
    // Safety net if the Realtime socket drops.
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("id, sender_id, body, created_at, read_at")
        .eq("conversation_id", conversationId!)
        .order("created_at")
      if (error) throw error
      return data
    },
  })
}

export function useSendMessage(conversationId: string | undefined) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: string) => {
      const { error } = await supabase
        .from("messages")
        .insert({
          conversation_id: conversationId!,
          body: body.trim().slice(0, MESSAGE_MAX_LENGTH),
        })
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: messagesKey(conversationId) })
      queryClient.invalidateQueries({ queryKey: conversationsKey(user?.id) })
    },
  })
}

/** Mark the other person's messages as read (clears the unread badge). */
export function useMarkRead() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (conversationId: string) => {
      const { data, error } = await supabase.rpc("mark_conversation_read", {
        p_conversation_id: conversationId,
      })
      if (error) throw error
      return data
    },
    onSuccess: (marked) => {
      if (marked > 0)
        queryClient.invalidateQueries({ queryKey: conversationsKey(user?.id) })
    },
  })
}

/** Open (or create) the buyer's conversation with a store. */
export function useStartConversation() {
  return useMutation({
    mutationFn: async (storeId: string) => {
      const { data, error } = await supabase.rpc("start_conversation", {
        p_store_id: storeId,
      })
      if (error) throw error
      return data
    },
  })
}
