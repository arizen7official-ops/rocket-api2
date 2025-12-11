// /api/withdraw.js
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;
/* =========== CONFIG =========== */
// ...
const WITHDRAW_API_URL = "https://rocket-api1.vercel.app/api/withdraw"; // ❗ ИСПОЛЬЗУЙТЕ ЭТОТ URL
/* ============================== */

export default async function handler(req, res) {
    // 1. Проверка метода запроса (должен быть POST)
    if (req.method !== 'POST') {
        return res.status(405).json({ status: 'error', message: 'Method Not Allowed' });
    }

    let payload;
    try {
        payload = req.body;
        // Проверка наличия основных полей
        if (!payload || !payload.uid || !payload.coins || !payload.addr) {
            return res.status(400).json({ status: 'error', message: 'Missing required fields in request body.' });
        }
    } catch (e) {
        return res.status(400).json({ status: 'error', message: 'Invalid JSON body.' });
    }

    const { uid, username, coins, tonAmount, addr } = payload;
    
    // 2. Формирование сообщения для Telegram (с использованием Markdown)
    const messageText = `
🚀 *НОВАЯ ЗАЯВКА НА ВЫВОД* 🚀
— — — — — — — — —
👤 Пользователь: @${username || 'N/A'}
🆔 TG ID: \`${uid}\`
💰 Монеты (списание): *${coins}*
💎 Эквивалент TON: *${tonAmount} TON*
✉️ Адрес кошелька: \`${addr}\`
— — — — — — — — —
_Обработайте заявку вручную и подтвердите TonAPI._
    `.trim();

    try {
        // 3. Отправка сообщения в Telegram
        const tgResponse = await fetch(BOT_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                chat_id: TELEGRAM_CHAT_ID,
                text: messageText,
                parse_mode: 'Markdown' // Используем Markdown для жирного шрифта
            })
        });

        // Проверка ответа Telegram API (очень важно)
        if (!tgResponse.ok) {
            const tgError = await tgResponse.json();
            console.error("Telegram API Error:", tgError);
            
            // Если Telegram API вернул ошибку, мы не можем считать заявку успешной.
            // Но мы не хотим, чтобы пользователь Mini App видел "ошибку сервера",
            // поэтому можем вернуть "ok", но логировать ошибку.
            // **ДЛЯ БОЛЬШЕЙ НАДЕЖНОСТИ: лучше вернуть 500.**
            
            // Здесь возвращаем 500, чтобы Mini App понял, что заявка НЕ прошла.
            return res.status(500).json({ status: 'error', message: `Telegram notification failed: ${tgError.description || tgError.message}` });
        }

        // 4. УСПЕХ: Отправка ответа Mini App
        // После этого Mini App спишет монеты и сохранит историю.
        return res.status(200).json({ status: 'ok', message: 'Withdrawal request received and notification sent.' });

    } catch (error) {
        console.error("Vercel General Error:", error);
        // Если ошибка сети или JS
        return res.status(500).json({ status: 'error', message: `Internal server error: ${error.message}` });
    }
}