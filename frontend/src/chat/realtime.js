import Echo from 'laravel-echo'
import Pusher from 'pusher-js'
import { apiClient } from '../api/client'

window.Pusher = Pusher

export function createChatEcho(token) {
  const scheme = import.meta.env.VITE_REVERB_SCHEME || 'http'
  const host = import.meta.env.VITE_REVERB_HOST || window.location.hostname

  return new Echo({
    broadcaster: 'reverb',
    key: import.meta.env.VITE_REVERB_APP_KEY,
    wsHost: host,
    wsPort: Number(import.meta.env.VITE_REVERB_PORT || 8080),
    wssPort: Number(import.meta.env.VITE_REVERB_PORT || 443),
    forceTLS: scheme === 'https',
    enabledTransports: ['ws', 'wss'],
    authorizer: (channel) => ({
      authorize: (socketId, callback) => {
        apiClient.post('/broadcasting/auth', {
          socket_id: socketId,
          channel_name: channel.name,
        }, token ? { headers: { Authorization: `Bearer ${token}` } } : {})
          .then(({ data }) => callback(null, data))
          .catch((error) => callback(error, error.response?.data))
      },
    }),
  })
}
