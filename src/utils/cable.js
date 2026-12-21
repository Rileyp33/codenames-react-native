// Small Action Cable client for React Native. The official package expects a
// browser. Reconnects by itself, including after the app was in the background.
const STALE_AFTER = 8000 // the server pings every 3 seconds

export const createConsumer = (url, { retryDelay = 1500, checkEvery = 2000 } = {}) => {
  const channels = new Map() // identifier -> { subscribers, confirmed }
  let socket = null
  let monitor = null
  let retry = null
  let lastMessage = 0
  let closed = false

  const transmit = (command, identifier, data) => {
    if (!socket || socket.readyState !== 1) return false
    socket.send(JSON.stringify({ command, identifier, ...(data ? { data: JSON.stringify(data) } : {}) }))
    return true
  }

  const notify = (identifier, callback, payload) => {
    const channel = channels.get(identifier)
    if (channel) channel.subscribers.forEach((s) => s[callback] && s[callback](payload))
  }

  const drop = () => {
    if (!socket) return
    const old = socket
    socket = null
    old.onopen = old.onmessage = old.onclose = old.onerror = null
    try { old.close() } catch (error) {}
    channels.forEach((channel, identifier) => {
      if (channel.confirmed) notify(identifier, 'disconnected')
      channel.confirmed = false
    })
  }

  const reconnect = () => {
    drop()
    clearTimeout(retry)
    if (!closed) retry = setTimeout(open, retryDelay)
  }

  const open = () => {
    if (closed) return
    lastMessage = Date.now()
    socket = new WebSocket(url, ['actioncable-v1-json'])
    socket.onclose = reconnect
    socket.onerror = reconnect
    socket.onmessage = (event) => {
      lastMessage = Date.now()
      const { type, identifier, message } = JSON.parse(event.data)
      if (type === 'welcome') {
        channels.forEach((_, id) => transmit('subscribe', id))
      } else if (type === 'confirm_subscription') {
        channels.get(identifier).confirmed = true
        notify(identifier, 'connected')
      } else if (type === 'reject_subscription') {
        notify(identifier, 'rejected')
      } else if (type === 'disconnect') {
        reconnect()
      } else if (!type && identifier) {
        notify(identifier, 'received', message)
      }
    }
  }

  const start = () => {
    if (monitor || closed) return
    open()
    monitor = setInterval(() => {
      if (socket && Date.now() - lastMessage > STALE_AFTER) reconnect()
    }, checkEvery)
  }

  return {
    subscriptions: {
      create: (params, callbacks) => {
        const identifier = JSON.stringify(params)
        const existing = channels.get(identifier)
        if (existing) {
          existing.subscribers.push(callbacks)
          if (existing.confirmed && callbacks.connected) callbacks.connected()
        } else {
          channels.set(identifier, { subscribers: [callbacks], confirmed: false })
          start()
          transmit('subscribe', identifier)
        }
        return {
          // False means it was not sent because the connection is down.
          send: (data) => Boolean(channels.get(identifier)?.confirmed) && transmit('message', identifier, data),
          unsubscribe: () => {
            const channel = channels.get(identifier)
            if (!channel) return
            channel.subscribers = channel.subscribers.filter((s) => s !== callbacks)
            if (!channel.subscribers.length) {
              channels.delete(identifier)
              transmit('unsubscribe', identifier)
            }
          }
        }
      }
    },
    disconnect: () => {
      closed = true
      clearInterval(monitor)
      clearTimeout(retry)
      channels.clear()
      drop()
    }
  }
}
