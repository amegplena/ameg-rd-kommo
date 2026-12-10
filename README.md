# AMEG · RD Station → Kommo

Recebe conversões do RD Station Marketing e cria ou atualiza contatos e oportunidades na Kommo da AMEG. Base copiada de `nutmed-rd-kommo` em 09/12/2026 (sem as funções específicas da NutMed: perfil "Você é", robôs por etapa, motivo de perda e retomar contato).

## Pendências (dados da AMEG)

- [ ] Subdomínio Kommo (`KOMMO_SUBDOMAIN`).
- [ ] Token de longa duração (`KOMMO_LONG_LIVED_TOKEN`).
- [x] Funil `Funil Tempo Med`, etapa `NOVOS LEADS RD` (padrões no código; trocáveis por `KOMMO_PIPELINE_NAME` / `KOMMO_ENTRY_STAGE_NAME`).
- [ ] Vendedores e divisão dos leads (`KOMMO_DISTRIBUTION`, ex.: `Ana:50,Bruno:50`) ou responsável fixo (`KOMMO_RESPONSIBLE_USER_ID`).
- [ ] Cursos (nome + palavras-chave + modalidade) em `courseKeywords`, `src/config/products.ts`.
- [ ] Projeto na Vercel e automações no RD.

## Rotas

| Rota / `event_identifier` | Produto | Tags |
|---|---|---|
| `tempo-med` (automação do RD da Tempo Med) | Tempo Med | `RD`, `Tempo Med` |
| `tempo-med-ameg` (automação do RD da AMEG) | Tempo Med | `RD`, `Tempo Med`, `RD AMEG` |
| `ameg-geral` | AMEG | `RD`, `AMEG` |
| Curso reconhecido pelo nome da conversão | Nome do curso | curso, modalidade |

Enquanto os cursos não forem cadastrados, **qualquer conversão não reconhecida vai para a rota `ameg-geral`**, para nenhum lead se perder.

Webhook padrão: `POST /api/webhooks/rd?secret=SEGREDO`.

Automação RD (**Enviar Leads para Integração**): `POST /api/webhooks/rd/<rota>/SEGREDO`, por exemplo `/api/webhooks/rd/ameg-geral/SEGREDO`. Se a última conversão do contato for um curso conhecido, ela vale; senão, vale a rota da URL.

Saúde: `GET /api/health`.

## Robô da Leadster (Tempo Med)

Página: planosdesaudecwb.com.br/operadoras/tempo-med. No RD da AMEG entram como as conversões "Conversão Chatbot - Tempo Med" (robô) e "Formulário Tempo Med" (formulário do site: nome, telefone e e-mail). A automação "Integração Kommo - Tempo Med" do RD da AMEG envia as duas para `/api/webhooks/rd/tempo-med-ameg/SEGREDO`. O robô pergunta nome, e-mail, telefone, "Pessoa Física ou Jurídica" e "Quantas vidas" e manda para o RD.

| Pergunta do robô | Campo na Kommo (oportunidade, grupo Principal) |
|---|---|
| Pessoa Fisica ou Juridica | Pessoa Física ou Jurídica (lista) |
| Quantas vidas | Quantas vidas (texto) |
| Número de Vidas (RD AMEG) | Quantas vidas |
| Plano de Interesse, CNPJ, CPF, Número de Colaboradores, Assunto, Mensagem | campos de mesmo nome |
| Sobrenome (cf_sobrenome) | junta ao nome do contato |
| — (rota) | Operadora, Evento RD (nome real da conversão), Origem RD, Data da conversão, UTMs |

## Comportamento

- O contato é localizado por telefone ou e-mail; telefones brasileiros são normalizados para `+55`. Nome e sobrenome ficam separados no contato.
- Uma oportunidade aberta do mesmo produto no mesmo funil é atualizada; sem ela, uma nova é criada na etapa de entrada.
- Curso: palavras-chave no nome da conversão; modalidade (`Presencial`/`EAD`) pelo nome ou fixa por curso.
- Funil padrão `Funil Tempo Med` (aceita também só `Tempo Med`). Etapa padrão `NOVOS LEADS RD`; se não existir, o lead entra na primeira etapa do funil por ordem, ignorando "Incoming leads" (etapa de leads de entrada) e as fechadas (ganho 142 / perdido 143).
- Funil, etapa e campos personalizados são localizados pelo nome; campos ausentes geram aviso sem bloquear o lead.
- UTMs e origem do RD vão para os campos `UTM_*`, `Origem RD`, `Evento RD`, `Curso`, `Modalidade` etc., quando existirem na Kommo.
- Responsável: com `KOMMO_DISTRIBUTION` vazia (padrão), a integração não define responsável e fica o padrão da Kommo / robôs. Com ela preenchida, os leads são divididos por porcentagem e o mesmo contato fica sempre com a mesma pessoa.
- Os logs não registram nome, e-mail, telefone nem valores dos campos.

## Implantação segura

1. Copie `.env.example` para `.env.local` (ou configure na Vercel). Nunca versione o token.
2. Publique com `KOMMO_SYNC_ENABLED=false`, envie uma conversão de teste de cada formulário e confira no log as chaves recebidas.
3. Ajuste o mapeamento e mude para `true`.

Comandos: `npm ci`, `npm test`, `npm run lint`, `npm run build`.
