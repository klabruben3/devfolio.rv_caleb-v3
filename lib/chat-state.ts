export function mergeChatRow<T extends{id:string}>(rows:T[]|null,incoming:T,insertOnly=false):T[]{
  const current=rows||[];
  if(!current.some(row=>row.id===incoming.id))return [...current,incoming];
  // INSERT and UPDATE subscriptions can arrive in either order. A late INSERT must
  // not replace a newer update or add a second copy of the conversation.
  if(insertOnly)return current;
  return current.map(row=>row.id===incoming.id?{...row,...incoming}:row);
}
export function unreadChatCount(rows:readonly {admin_read:boolean}[]|null){
  return rows===null?null:rows.filter(row=>row.admin_read===false).length;
}
