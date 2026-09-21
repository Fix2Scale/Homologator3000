-- Traslado desde otra IES sin título: trae certificado de notas y contenidos, no diploma.
alter type tipo_homologacion add value if not exists 'transferencia';
