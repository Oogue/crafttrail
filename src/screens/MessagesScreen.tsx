import { useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import { useNavigate, useParams } from "react-router"
import { MessageCircle, Search, Send, Store } from "lucide-react"
import { useAuth } from "@/auth/authContext"
import { ScreenHeader } from "@/components/ScreenHeader"
import { StatusCard } from "@/components/StatusCard"
import {
  MESSAGE_MAX_LENGTH,
  useConversationMessages,
  useConversations,
  useMarkRead,
  useSendMessage,
} from "@/hooks/useMessages"
import { useMyStore } from "@/hooks/useMyStore"
import { loadErrorDetail } from "@/lib/errors"
import { chatDay, chatTime, initialsAvatar, sameManilaDay } from "@/lib/format"
import { paths } from "@/lib/paths"

type Conversation = NonNullable<ReturnType<typeof useConversations>["data"]>[number]

/** Name and picture of the other person in a conversation. */
const otherParty = (c: Conversation, asSeller: boolean) =>
  asSeller
    ? {
        name: c.buyer_name || "Craft Trail visitor",
        image: initialsAvatar(c.buyer_name || "?"),
      }
    : {
        name: c.store_name,
        image: c.store_image ?? initialsAvatar(c.store_name),
      }

export function MessagesScreen({ seller = false }: { seller?: boolean }) {
  const { conversationId } = useParams()
  const conversations = useConversations(seller)
  const current = conversations.data?.find((c) => c.id === conversationId)

  if (conversationId) {
    return (
      <ChatView
        seller={seller}
        conversationId={conversationId}
        conversation={current}
        loading={conversations.isPending}
      />
    )
  }
  return <ConversationList seller={seller} conversations={conversations} />
}

function ConversationList({
  seller,
  conversations,
}: {
  seller: boolean
  conversations: ReturnType<typeof useConversations>
}) {
  const navigate = useNavigate()
  const store = useMyStore()
  const [search, setSearch] = useState("")
  const list = useMemo(() => {
    const q = search.trim().toLowerCase()
    const rows = conversations.data ?? []
    if (!q) return rows
    return rows.filter((c) =>
      `${otherParty(c, seller).name} ${c.last_message ?? ""}`
        .toLowerCase()
        .includes(q),
    )
  }, [conversations.data, search, seller])

  const open = (id: string) =>
    navigate(seller ? paths.seller.conversation(id) : paths.conversation(id))

  return (
    <div className="screen scroll-screen">
      <ScreenHeader
        title={seller ? "Customer messages" : "Messages"}
        subtitle={
          seller
            ? `Reply as ${store.data?.name ?? "your store"}`
            : "Chat directly with makers"
        }
        goBack={() => navigate(seller ? paths.seller.dashboard : paths.profile)}
        action={<MessageCircle size={22} />}
      />
      <main className="content">
        <label className="input-field search-input">
          <Search size={18} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search conversations"
            aria-label="Search conversations"
          />
        </label>
        {conversations.isPending ? (
          <StatusCard kind="loading" title="Loading conversations…" />
        ) : conversations.isError ? (
          <StatusCard
            kind="error"
            title="Couldn’t load your messages"
            detail={loadErrorDetail(conversations.error)}
            action={
              <button
                className="text-action"
                onClick={() => conversations.refetch()}
              >
                Try again
              </button>
            }
          />
        ) : list.length === 0 ? (
          <StatusCard
            kind="empty"
            title={search ? "No conversations match" : "No conversations yet"}
            detail={
              search
                ? "Try another name or word."
                : seller
                  ? "Questions from buyers will appear here."
                  : "Open any piece and tap “Ask the maker a question”."
            }
          />
        ) : (
          <div className="conversation-list">
            {list.map((c) => {
              const who = otherParty(c, seller)
              return (
                <button key={c.id} onClick={() => open(c.id)}>
                  <img src={who.image} alt="" />
                  <div>
                    <div>
                      <strong>{who.name}</strong>
                      <span>{chatTime(c.last_message_at)}</span>
                    </div>
                    <p>{c.last_message ?? "No messages yet"}</p>
                  </div>
                  {c.unread > 0 && (
                    <i aria-label={`${c.unread} unread`}>{c.unread}</i>
                  )}
                </button>
              )
            })}
          </div>
        )}
        <div className="message-tip">
          <Store size={21} />
          <p>
            {seller
              ? "Quick, thoughtful replies help customers feel connected to your craft."
              : "Your conversations directly support independent local stores. Messages are private to you and the store."}
          </p>
        </div>
      </main>
    </div>
  )
}

function ChatView({
  seller,
  conversationId,
  conversation,
  loading,
}: {
  seller: boolean
  conversationId: string
  conversation: Conversation | undefined
  loading: boolean
}) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const messages = useConversationMessages(conversationId)
  const send = useSendMessage(conversationId)
  const { mutate: markRead } = useMarkRead()
  const [draft, setDraft] = useState("")
  const body = useRef<HTMLDivElement>(null)
  const listPath = seller ? paths.seller.messages : paths.messages
  const who = conversation ? otherParty(conversation, seller) : null

  // Clear the unread badge whenever the other person's messages arrive.
  const unreadFromThem =
    messages.data?.filter((m) => m.sender_id !== user?.id && !m.read_at)
      .length ?? 0
  useEffect(() => {
    if (unreadFromThem > 0) markRead(conversationId)
  }, [unreadFromThem, conversationId, markRead])

  // Keep the newest message in view.
  const count = messages.data?.length ?? 0
  useEffect(() => {
    body.current?.scrollTo({ top: body.current.scrollHeight })
  }, [count])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const text = draft.trim()
    if (!text || send.isPending) return
    send.mutate(text, { onSuccess: () => setDraft("") })
  }

  if (!loading && !conversation) {
    return (
      <div className="screen scroll-screen">
        <ScreenHeader title="Messages" goBack={() => navigate(listPath)} />
        <main className="content">
          <StatusCard
            kind="empty"
            title="This conversation isn’t available"
            detail="It may belong to another account."
            action={
              <button
                className="text-action"
                onClick={() => navigate(listPath)}
              >
                Back to messages
              </button>
            }
          />
        </main>
      </div>
    )
  }

  return (
    <div className="screen chat-screen">
      <ScreenHeader
        title={who?.name ?? "…"}
        subtitle={
          seller
            ? "Private chat with your customer"
            : "Private chat with the maker"
        }
        goBack={() => navigate(listPath)}
        action={who && <img className="chat-avatar" src={who.image} alt="" />}
      />
      <div className="chat-body" ref={body}>
        {messages.isPending ? (
          <div className="date-pill">Loading…</div>
        ) : messages.isError ? (
          <StatusCard
            kind="error"
            title="Couldn’t load messages"
            detail={loadErrorDetail(messages.error)}
            action={
              <button
                className="text-action"
                onClick={() => messages.refetch()}
              >
                Try again
              </button>
            }
          />
        ) : messages.data.length === 0 ? (
          <div className="date-pill">Say hello and ask your question</div>
        ) : (
          messages.data.map((m, i) => {
            const prev = messages.data[i - 1]
            return (
              <div key={m.id} style={{ display: "contents" }}>
                {(!prev || !sameManilaDay(prev.created_at, m.created_at)) && (
                  <div className="date-pill">{chatDay(m.created_at)}</div>
                )}
                <div
                  className={`bubble ${
                    m.sender_id === user?.id ? "mine" : "theirs"
                  }`}
                >
                  {m.body}
                </div>
              </div>
            )
          })
        )}
      </div>
      {/* The "+" attachment button is hidden until attachments exist (PLAN.md). */}
      <form
        className="message-form"
        style={{ gridTemplateColumns: "1fr 38px" }}
        onSubmit={submit}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Write a message"
          aria-label="Write a message"
          maxLength={MESSAGE_MAX_LENGTH}
        />
        <button
          type="submit"
          aria-label="Send message"
          disabled={!draft.trim() || send.isPending}
        >
          <Send size={19} />
        </button>
      </form>
      {send.isError && (
        <div className="toast" role="alert">
          Couldn’t send. {loadErrorDetail(send.error)}
        </div>
      )}
    </div>
  )
}
