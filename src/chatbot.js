export function initChatbot(rootEl) {
  const apiKey = import.meta.env.VITE_GPT_API_KEY

  rootEl.innerHTML = `
  <div class="chatbot">
    <div class="chat-header">
      <div class="chat-emoji" aria-hidden="true" style="font-size:1.6rem;">🍽️</div>
      <h1 class="chat-title">저녁 메뉴 추천 챗봇</h1>
      <span class="chat-badge">AI 추천</span>
    </div>

    <div class="chat-window">
      <div id="chat-messages" class="chat-messages"></div>
    </div>

    <form id="chat-form" class="input-bar">
      <input id="user-input" class="text-input" type="text" placeholder="예: 한식으로 빨리 만들 수 있는 가벼운 메뉴 추천해줘" />
      <button id="send-btn" class="send-button" type="submit">전송</button>
    </form>
  </div>
`

  const messagesEl = document.getElementById('chat-messages')
  const formEl = document.getElementById('chat-form')
  const inputEl = document.getElementById('user-input')
  const sendBtn = document.getElementById('send-btn')

  const messages = [
    {
      role: 'system',
      content:
        'You are a helpful dinner recommendation assistant for Korean users. ' +
        'Always answer in Korean. Provide 2-4 concrete dinner menu options, with short reasons, ' +
        'and a quick recipe or place-category suggestion if relevant. Ask a brief follow-up if info is missing.',
    },
  ]

  function appendMessage(role, text) {
    const row = document.createElement('div')
    row.className = `row ${role === 'user' ? 'user' : 'bot'}`
    const bubble = document.createElement('div')
    bubble.className = `bubble ${role === 'user' ? 'bubble--user' : 'bubble--bot'}`
    bubble.innerHTML = escapeHTML(text)
    row.appendChild(bubble)
    messagesEl.appendChild(row)
    messagesEl.parentElement.scrollTop = messagesEl.parentElement.scrollHeight
  }

  function escapeHTML(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;')
  }

  function showTyping() {
    const row = document.createElement('div')
    row.className = 'row bot'
    row.id = 'typing-row'
    const bubble = document.createElement('div')
    bubble.className = 'bubble bubble--bot'
    bubble.innerHTML = `
      <span class="typing" aria-label="입력중">
        <span class="dot"></span><span class="dot"></span><span class="dot"></span>
      </span>
    `
    row.appendChild(bubble)
    messagesEl.appendChild(row)
    messagesEl.parentElement.scrollTop = messagesEl.parentElement.scrollHeight
  }

  function hideTyping() {
    const row = document.getElementById('typing-row')
    if (row) row.remove()
  }

  async function sendToOpenAI(userText) {
    if (!apiKey) {
      throw new Error('VITE_GPT_API_KEY가 설정되지 않았습니다. .env에 VITE_GPT_API_KEY=... 를 추가하세요.')
    }

    const body = {
      model: 'gpt-4o-mini',
      messages: [
        ...messages,
        { role: 'user', content: userText },
      ],
      temperature: 0.7,
    }

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
    })

    if (!res.ok) {
      const errText = await res.text().catch(() => '')
      throw new Error(`OpenAI API 오류: ${res.status} ${res.statusText} ${errText}`)
    }

    const data = await res.json()
    const text = data?.choices?.[0]?.message?.content?.trim() || '추천을 불러오지 못했습니다.'
    return text
  }

  // greet
  appendMessage('assistant', '안녕하세요! 어떤 저녁이 땡기세요? 예: 한식, 매운거, 다이어트, 빠른 조리 등')

  formEl.addEventListener('submit', async (e) => {
    e.preventDefault()
    const userText = inputEl.value.trim()
    if (!userText) return

    appendMessage('user', userText)
    inputEl.value = ''
    inputEl.disabled = true
    sendBtn.disabled = true
    sendBtn.textContent = '전송중...'
    showTyping()

    try {
      const reply = await sendToOpenAI(userText)
      hideTyping()
      appendMessage('assistant', reply)
      messages.splice(1, messages.length - 1, { role: 'user', content: userText }, { role: 'assistant', content: reply })
    } catch (err) {
      hideTyping()
      appendMessage('assistant', String(err.message || err))
    } finally {
      inputEl.disabled = false
      sendBtn.disabled = false
      sendBtn.textContent = '전송'
      inputEl.focus()
    }
  })
}


