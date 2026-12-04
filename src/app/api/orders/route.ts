import { NextRequest, NextResponse } from 'next/server';
import { sql, normalizeEthiopianPhone, escapeHtml, getActiveTelegramChatId } from '@/lib/db';
import { sendTelegramReceiptPhoto } from '@/lib/telegram';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const lotteryId = Number(formData.get('lotteryId'));
    const buyerName = String(formData.get('buyerName') || '').trim();
    const rawPhone = String(formData.get('phone') || '').trim();
    const ticketCount = Number(formData.get('ticketCount') || 1);
    const paymentMethod = String(formData.get('paymentMethod') || '').trim();
    const rawRef = String(formData.get('transactionRef') || '').trim();
    const receipt = formData.get('receipt') as File | null;

    if (!lotteryId) {
      return NextResponse.json({ error: 'ሎተሪ አልተመረጠም።' }, { status: 400 });
    }
    if (!buyerName || buyerName.length < 2) {
      return NextResponse.json({ error: 'እባክዎ ሙሉ ስምዎን ያስገቡ።' }, { status: 400 });
    }
    const phone = normalizeEthiopianPhone(rawPhone);
    if (!phone) {
      return NextResponse.json(
        { error: 'ትክክለኛ የኢትዮጵያ ስልክ ቁጥር ያስገቡ (09... ወይም 07...)።' },
        { status: 400 }
      );
    }
    if (!Number.isInteger(ticketCount) || ticketCount < 1 || ticketCount > 200) {
      return NextResponse.json({ error: 'የትኬት ብዛት ከ1 እስከ 200 መሆን አለበት።' }, { status: 400 });
    }
    if (!paymentMethod) {
      return NextResponse.json({ error: 'የክፍያ አማራጭ ይምረጡ።' }, { status: 400 });
    }
    if (!receipt || receipt.size === 0) {
      return NextResponse.json({ error: 'እባክዎ የክፍያ ደረሰኝ ፎቶ (Screenshot) ያያይዙ።' }, { status: 400 });
    }
    if (!receipt.type.startsWith('image/') || receipt.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'ፎቶው ከ5MB ያልበለጠ ምስል መሆን አለበት።' }, { status: 400 });
    }

    // Verify lottery is active & fetch authoritative price
    const lotteryRows = await sql`
      SELECT id, title, ticket_price, status FROM lotteries WHERE id = ${lotteryId}
    `;
    const lottery = lotteryRows[0];
    if (!lottery || lottery.status !== 'ACTIVE') {
      return NextResponse.json({ error: 'ይህ ሎተሪ በአሁኑ ጊዜ ለሽያጭ ክፍት አይደለም።' }, { status: 400 });
    }

    const totalAmount = ticketCount * Number(lottery.ticket_price);
    const transactionRef = rawRef ? rawRef.toUpperCase() : null;

    // Insert order
    let order;
    try {
      const inserted = await sql`
        INSERT INTO orders (
          lottery_id, buyer_name, phone, ticket_count, total_amount, payment_method, transaction_ref
        )
        VALUES (
          ${lotteryId}, ${buyerName}, ${phone}, ${ticketCount}, ${totalAmount}, ${paymentMethod}, ${transactionRef}
        )
        RETURNING id
      `;
      order = inserted[0];
    } catch (dbErr: unknown) {
      const err = dbErr as { code?: string };
      if (err?.code === '23505') {
        return NextResponse.json(
          { error: 'ይህ የደረሰኝ ቁጥር (Transaction ID) ቀድሞ ተመዝግቧል።' },
          { status: 409 }
        );
      }
      throw dbErr;
    }

    const orderId = Number(order.id);
    const chatId = await getActiveTelegramChatId();

    let tgFileId: string | null = null;
    let tgMessageId: number | null = null;

    if (chatId) {
      const caption = [
        `🎟 <b>አዲስ የሎተሪ ትኬት ጥያቄ (#${orderId})</b>`,
        `🏆 ${escapeHtml(String(lottery.title))}`,
        ``,
        `👤 <b>ስም:</b> ${escapeHtml(buyerName)}`,
        `📞 <b>ስልክ:</b> <code>${phone}</code>`,
        `🎫 <b>ብዛት:</b> ${ticketCount} ትኬት`,
        `💰 <b>ጠቅላላ ብር:</b> ${totalAmount.toLocaleString()} ብር`,
        `🏦 <b>መንገድ:</b> ${escapeHtml(paymentMethod)}`,
        transactionRef ? `🔖 <b>Ref:</b> <code>${escapeHtml(transactionRef)}</code>` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const tgData = await sendTelegramReceiptPhoto({
        chatId,
        receiptFile: receipt,
        caption,
        orderId,
      });

      if (tgData?.ok) {
        const photos = tgData.result?.photo || [];
        tgFileId = photos[photos.length - 1]?.file_id || null;
        tgMessageId = tgData.result?.message_id || null;
      }
    }

    // Store lightweight DB fallback if Telegram wasn't configured or failed so Admin Dashboard can always preview the receipt
    let fallbackData: string | null = null;
    if (!tgFileId && receipt.size <= 2.5 * 1024 * 1024) {
      const buf = Buffer.from(await receipt.arrayBuffer());
      fallbackData = `data:${receipt.type};base64,${buf.toString('base64')}`;
    }

    await sql`
      UPDATE orders
      SET telegram_file_id = ${tgFileId},
          telegram_message_id = ${tgMessageId},
          receipt_fallback_data = ${fallbackData}
      WHERE id = ${orderId}
    `;

    return NextResponse.json({
      success: true,
      orderId,
      phone,
      totalAmount,
      message: 'ጥያቄዎ በተሳካ ሁኔታ ተልኳል! ኮሚቴው እንዳረጋገጠ በስልክ ቁጥርዎ ዲጂታል ትኬትዎን ማውረድ ይችላሉ።',
    });
  } catch (error) {
    console.error('POST /api/orders error:', error);
    return NextResponse.json({ error: 'ያልተጠበቀ ስህተት ተፈጥሯል። እባክዎ ደግመው ይሞክሩ።' }, { status: 500 });
  }
}
