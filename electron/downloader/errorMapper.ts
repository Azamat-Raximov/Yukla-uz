export function mapErrorToUzbek(rawError: string): string {
  const text = (rawError || '').toLowerCase();

  if (text.includes('edrivenotfound')) {
    return "Tanlangan yuklash diski yoki papkasi topilmadi. «Yuklash papkasi» tugmasi orqali mavjud papkani tanlang.";
  }

  if (
    text.includes('getaddrinfo') ||
    text.includes('failed to resolve') ||
    text.includes('name or service not known') ||
    text.includes('network is unreachable') ||
    text.includes('timed out') ||
    text.includes('connection reset') ||
    text.includes('unable to download webpage') ||
    text.includes('urlopen error') ||
    text.includes('enotfound') ||
    text.includes('econnrefused')
  ) {
    return "Internet aloqasi uzildi yoki saytga ulanib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring.";
  }

  if (
    text.includes('private video') ||
    text.includes('this video is private') ||
    text.includes('sign in to confirm your age') ||
    text.includes('members-only') ||
    text.includes('join this channel') ||
    text.includes('login required')
  ) {
    return "Bu video maxfiy, yosh chekloviga ega yoki faqat a'zolar uchun ochiq.";
  }

  if (
    text.includes('video unavailable') ||
    text.includes('this video is no longer available') ||
    text.includes('has been removed') ||
    text.includes('account associated with this video has been terminated') ||
    text.includes('404') ||
    text.includes('not a valid url') ||
    text.includes('unsupported url')
  ) {
    return "Video topilmadi — u o'chirilgan yoki kiritilgan havola noto'g'ri.";
  }

  if (
    text.includes('not available in your country') ||
    text.includes('geo-restricted') ||
    text.includes('uploader has not made this video available in your country')
  ) {
    return "Bu video sizning hududingizda ko'rish va yuklab olish uchun mavjud emas.";
  }

  if (
    text.includes('requested format is not available') ||
    text.includes('format is not available')
  ) {
    return "Tanlangan sifat ushbu video uchun mavjud emas. Boshqa sifatni tanlab ko'ring.";
  }

  if (
    text.includes('503') ||
    text.includes('502') ||
    text.includes('service unavailable') ||
    text.includes('bad gateway')
  ) {
    return "YouTube serveri vaqtincha band (503). «Qayta urinish» tugmasini bosing — yuklash kelgan joyidan davom etadi.";
  }

  if (text.includes('429') || text.includes('too many requests')) {
    return "YouTube so'rovlarga vaqtinchalik cheklov qo'ydi (429). Biroz kutib, qayta urinib ko'ring.";
  }

  if (
    text.includes('unable to extract') ||
    text.includes('signature extraction failed') ||
    text.includes('nsig extraction failed') ||
    text.includes('http error 403') ||
    text.includes('sign in to confirm you’re not a bot') ||
    text.includes("sign in to confirm you're not a bot")
  ) {
    return "YouTube tizimi yangilangan ko'rinadi. Sozlamalardagi «Tizim» bo'limidan yt-dlp ni yangilab, qayta urinib ko'ring.";
  }

  if (
    text.includes('no space left on device') ||
    text.includes('permission denied') ||
    text.includes('access is denied') ||
    text.includes('operation not permitted') ||
    text.includes('eacces') ||
    text.includes('eperm') ||
    text.includes('enospc')
  ) {
    return "Tanlangan papkaga fayl saqlab bo'lmadi. Papkaga yozish ruxsati va diskda bo'sh joy borligini tekshiring.";
  }

  if (text.includes('live event will begin') || text.includes('premieres in')) {
    return "Bu jonli efir yoki premyera hali boshlanmagan.";
  }

  if (text.includes('ffmpeg') && (text.includes('not found') || text.includes('cannot find'))) {
    return "FFmpeg komponenti topilmadi. Sozlamalardagi «Tizim» bo'limidan komponentlarni qayta tiklang.";
  }

  return "Yuklab olishda kutilmagan xatolik yuz berdi. Havolani tekshirib, qayta urinib ko'ring.";
}
