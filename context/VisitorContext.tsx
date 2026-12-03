"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { supabase } from "@/lib/supabase/client";
import { Message } from "@/components/ui/types";

type VisitorContextType = {
  chatId: string | null;
  initialize: () => Promise<void>;
  visitorName: string;
  visitorRead: boolean | null;
  messages: Message[];
};

const VisitorContext = createContext<VisitorContextType | null>(null);

export function VisitorProvider({ children }: { children: React.ReactNode }) {
  const [chatId, setChatId] = useState<string | null>(null);
  const [visitorName, setVisitorName] = useState<string>("");
  const [visitorRead, setVisitorRead] = useState<boolean | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const authEpoch=useRef(0);

  const initialize = useCallback(async () => {
    const epoch=authEpoch.current;
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user || user.is_anonymous === false) return;

    const { data: visitor, error } = await supabase
      .from("visitors")
      .select("chat_id, name")
      .single();

    // A temporary database/network failure must never revoke a saved guest session.
    if (error || !visitor || epoch!==authEpoch.current) return;

    setChatId(visitor.chat_id);
    setVisitorName(visitor.name);

    const { data: chat } = await supabase
      .from("chats")
      .select("visitor_read")
      .eq("id", visitor.chat_id)
      .single();

    if (chat) {
      setVisitorRead(chat.visitor_read);
    }

    // Initial messages fetch for chatID
    const { data: Messages } = await supabase
      .from("messages")
      .select("*")
      .eq("chat_id", visitor.chat_id)
      .order("time");

    if (Messages && epoch===authEpoch.current) {
      setMessages(Messages);
    }
  }, []);

  useEffect(() => {
    // Wait for the existing browser session to finish restoring before loading private rows.
    let active = true;
    void supabase.auth.getSession().then(() => { if (active) void initialize(); });
    return () => {
      active=false;
      // This is a numeric invalidation counter, not a DOM ref; the latest value is intentional.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      authEpoch.current++;
    };
  }, [initialize]);

  useEffect(()=>{
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{
      if(!session||session.user.is_anonymous===false){
        authEpoch.current++;
        setChatId(null);setVisitorName('');setVisitorRead(null);setMessages([]);
      }
    });
    return()=>subscription.unsubscribe();
  },[]);

  useEffect(() => {
    if (!chatId) return;

    const visitorChatChannel = supabase
      .channel(`visitor-chat-${chatId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "chats",
          filter: `id=eq.${chatId}`,
        },
        (payload) => {
          setVisitorRead(payload.new.visitor_read);
        },
      )
      .subscribe();

    // Keeps visitor chats updated
    const messagesInsertsChannel = supabase
      .channel(`messages-${chatId}-visitor`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `chat_id=eq.${chatId}`,
        },
        (payload) => {
          const isConcern = payload.new.chat_id === chatId;
          if (!isConcern) return;

          setMessages((prev) => prev.some(m=>m.id===payload.new.id)?prev:[...prev, payload.new as Message]);
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(visitorChatChannel);
      supabase.removeChannel(messagesInsertsChannel);
    };
  }, [chatId]);

  return (
    <VisitorContext.Provider
      value={{
        chatId,
        initialize,
        visitorName,
        visitorRead,
        messages,
      }}
    >
      {children}
    </VisitorContext.Provider>
  );
}

export function useVisitorContext() {
  const context = useContext(VisitorContext);
  if (!context)
    throw new Error("useVisitorContext cannot be used outside VisitorProvider");
  return context;
}
