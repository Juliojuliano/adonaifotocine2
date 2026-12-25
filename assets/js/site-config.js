/* =====================================================
   CONFIGURAÇÃO COMPARTILHADA
   Usada pelo site (assets/js/main.js) e pelo painel do
   fotógrafo (admin/js/upload.js). Substitua pelos dados reais
   do seu negócio / integrações — veja o passo a passo em
   README.md.
===================================================== */
window.SITE_CONFIG = {
  // WhatsApp (DDI + DDD + número, só dígitos)
  WHATSAPP_NUMBER: "5511965754892",

  // Vídeo de destaque (seção "Assista a um dos nossos filmes").
  // Cole aqui só o ID do vídeo no YouTube — o trecho depois de "v=" no
  // link (ex.: https://www.youtube.com/watch?v=AbCdEfGhIjK → "AbCdEfGhIjK").
  // Deixe vazio para a seção não aparecer no site.
  SHOWREEL_YOUTUBE_ID: "",

  // Quantas fotos o portfólio mostra por vez (botão "Ver mais fotos").
  GALLERY_PAGE_SIZE: 12,

  // Cloudinary — https://cloudinary.com (conta gratuita)
  // Cloud name: aparece no topo do Dashboard do Cloudinary.
  CLOUDINARY_CLOUD_NAME: "f5ztoifv",
  // Upload preset "unsigned": Settings → Upload → Upload presets → Add.
  CLOUDINARY_UPLOAD_PRESET: "obwhhzbn",

  // Senha do painel do fotógrafo (admin/), em SHA-256 — nunca coloque a
  // senha em texto puro aqui nem em comentário. Ao trocar a senha,
  // atualize este hash E a variável ADMIN_PASSWORD_SHA256 na Vercel
  // com o mesmo valor, senão o painel entra mas não publica.
  // Para gerar o hash de uma senha nova, abra o console do navegador
  // em qualquer página do site e rode:
  //   crypto.subtle.digest("SHA-256", new TextEncoder().encode("sua-senha-nova"))
  //     .then(b => console.log(Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2,"0")).join("")))
  ADMIN_PASSWORD_SHA256: "73e76d35826c1623a5a4c82f091f3123151ac0c684d637bc346679a569fa0302",

  // Limite de compressão aplicado no navegador antes do envio, para as
  // fotos não pesarem: cada imagem é redimensionada (mantendo a
  // proporção) até este tamanho máximo no lado maior e reexportada como
  // JPEG na qualidade abaixo. Ajuste se quiser fotos maiores/menores.
  UPLOAD_MAX_DIMENSION_PX: 2000,
  UPLOAD_JPEG_QUALITY: 0.82
};
