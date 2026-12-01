import { useState, type FormEvent } from "react"
import { MessageCircle, Plus, Search, Send, Store } from "lucide-react"
import { ScreenHeader } from "@/components/ScreenHeader"
import { images } from "@/data/mock"
import { type Screen } from "@/types"

export function MessagesScreen({
  navigate,
  seller = false,
}: {
  navigate: (s: Screen) => void
  seller?: boolean
}) {
  const [selected, setSelected] = useState(false)
  const [message, setMessage] = useState("")
  const [sent, setSent] = useState<string[]>([])
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!message.trim()) return
    setSent([...sent, message])
    setMessage("")
  }
  if (!selected)
    return (
      <div className="screen scroll-screen">
        <ScreenHeader
          title={seller ? "Customer messages" : "Messages"}
          subtitle={
            seller ? "Reply as Habi at Kultura" : "Chat directly with makers"
          }
          goBack={() => navigate(seller ? "seller-dashboard" : "more")}
          action={<MessageCircle size={22} />}
        />
        <main className="content">
          <label className="input-field search-input">
            <Search size={18} />
            <input placeholder="Search conversations" />
          </label>
          <div className="conversation-list">
            <button onClick={() => setSelected(true)}>
              <img src={images.textiles} alt="" />
              <div>
                <div>
                  <strong>{seller ? "Mara Santos" : "Habi at Kultura"}</strong>
                  <span>10:42 AM</span>
                </div>
                <p>
                  {seller
                    ? "Is the blue Inabel table runner still available?"
                    : "Yes, we can reserve the blue Inabel runner..."}
                </p>
              </div>
              <i>2</i>
            </button>
            <button onClick={() => setSelected(true)}>
              <img src={images.pottery} alt="" />
              <div>
                <div>
                  <strong>
                    {seller ? "Paolo Reyes" : "Likha Clay Studio"}
                  </strong>
                  <span>Yesterday</span>
                </div>
                <p>
                  {seller
                    ? "Can I still join Saturday’s weaving demo?"
                    : "Your workshop booking is confirmed."}
                </p>
              </div>
            </button>
          </div>
          <div className="message-tip">
            <Store size={21} />
            <p>
              {seller
                ? "Quick, thoughtful replies help customers feel connected to your craft."
                : "Your conversations directly support independent local stores. Most reply within a few hours."}
            </p>
          </div>
        </main>
      </div>
    )
  return (
    <div className="screen chat-screen">
      <ScreenHeader
        title={seller ? "Mara Santos" : "Habi at Kultura"}
        subtitle={
          seller
            ? "Asking about Inabel Table Runner"
            : "Usually replies within 1 hour"
        }
        goBack={() => setSelected(false)}
        action={<img className="chat-avatar" src={images.textiles} alt="" />}
      />
      <div className="chat-body">
        <div className="date-pill">Today</div>
        <div className={`bubble ${seller ? "mine" : "theirs"}`}>
          Kumusta! How can we help with your craft search?
        </div>
        <div className={`bubble ${seller ? "theirs" : "mine"}`}>
          Hi! Is the blue Inabel table runner still available?
        </div>
        <div className={`bubble ${seller ? "mine" : "theirs"}`}>
          Yes, we can reserve it until Saturday. Each piece is woven by Aling
          Nena in Ilocos.
        </div>
        {sent.map((item, i) => (
          <div className={`bubble ${seller ? "mine" : "mine"}`} key={i}>
            {item}
          </div>
        ))}
      </div>
      <form className="message-form" onSubmit={submit}>
        <button
          type="button"
          onClick={() => navigate(seller ? "seller-products" : "products")}
        >
          <Plus size={20} />
        </button>
        <input
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Write a message"
        />
        <button type="submit" aria-label="Send message">
          <Send size={19} />
        </button>
      </form>
    </div>
  )
}
