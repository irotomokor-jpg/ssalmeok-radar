// 선택적 신규 IT·전자 초특가 & 기프티콘·쌀먹 알림 모듈 (Discord Webhook / Telegram Bot)
// 키워드 지정 없이도 "진짜 싼 IT/전자기기(역대가·고할인·반응폭발)"와 신규 기프티콘을 자동 감지해 알림!

export async function sendNotifications(newItems) {
  const discordUrl = process.env.DISCORD_WEBHOOK_URL?.trim();
  const tgToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const tgChatId = process.env.TELEGRAM_CHAT_ID?.trim();
  const pagesUrl = process.env.RADAR_PAGES_URL?.trim() || '';

  if (!discordUrl && !(tgToken && tgChatId)) {
    return { sent: false, reason: 'no-webhook-configured' };
  }

  const hotTech = newItems
    .filter((i) => !i.isEnded && i.isHotTechDeal && i.bargainScore >= 42)
    .sort((a, b) => (b.bargainRank || 0) - (a.bargainRank || 0))
    .slice(0, 6);

  const giftAndSsal = newItems
    .filter(
      (i) =>
        !i.isEnded &&
        !hotTech.some((t) => t.id === i.id) &&
        (i.isGifticon || (i.isSsalmeok && i.ssalmeokScore >= 58))
    )
    .slice(0, 5);

  if (!hotTech.length && !giftAndSsal.length) {
    return { sent: false, reason: 'no-worthy-new-items' };
  }

  const sections = [];

  if (hotTech.length) {
    const lines = hotTech.map((it) => {
      const link = it.entryUrl || it.url;
      const price = it.priceText ? ` [${it.priceText}]` : '';
      const reasons = (it.bargainReasons || []).length ? ` · ${it.bargainReasons.join(', ')}` : '';
      return `• 💻 [${it.sourceShort}] ${it.title}${price} (특가 ${it.bargainScore}점${reasons})\n  ${link}`;
    });
    sections.push(`⚡ **IT·전자기기 초특가 ${hotTech.length}건 감지!**\n${lines.join('\n')}`);
  }

  if (giftAndSsal.length) {
    const lines = giftAndSsal.map((it) => {
      const link = it.entryUrl || it.url;
      const ans = it.quickAnswer ? ` (💡정답: ${it.quickAnswer})` : '';
      const due = it.deadline ? ` [⏰${it.deadline}]` : '';
      return `• ${it.primaryCategoryEmoji} [${it.sourceShort}] ${it.title}${ans}${due}\n  ${link}`;
    });
    sections.push(`☕ **신규 기프티콘·쌀먹 ${giftAndSsal.length}건**\n${lines.join('\n')}`);
  }

  const footer = pagesUrl ? `\n\n📱 대시보드 바로가기: ${pagesUrl}` : '';
  const textBody = `${sections.join('\n\n')}${footer}`;

  const results = [];

  if (discordUrl) {
    try {
      const res = await fetch(discordUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: textBody.slice(0, 1950) }),
      });
      results.push({ channel: 'discord', ok: res.ok, status: res.status });
    } catch (err) {
      results.push({ channel: 'discord', ok: false, error: err.message });
    }
  }

  if (tgToken && tgChatId) {
    try {
      const res = await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: tgChatId,
          text: textBody.replace(/\*\*/g, '').slice(0, 4000),
          disable_web_page_preview: true,
        }),
      });
      results.push({ channel: 'telegram', ok: res.ok, status: res.status });
    } catch (err) {
      results.push({ channel: 'telegram', ok: false, error: err.message });
    }
  }

  return { sent: true, count: hotTech.length + giftAndSsal.length, results };
}
