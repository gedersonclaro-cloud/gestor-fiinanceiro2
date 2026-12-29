# Gestor Financeiro

App financeiro pessoal do Gederson, em HUD limpo estilo aplicativo de banco — sem milhões de informações jogadas na tela.

Um número-herói (**sobra segura do mês**), ritmo por dia, no máximo um alerta quando algo pede ação e três linhas: **Casa**, **Mesas** e **Vakaaly**. O detalhe abre no toque, em folhas (bottom sheets).

## O que tem

- Sobra segura = renda − gastos − contas fixas − guardado, com explicação "como cheguei aqui"
- Lançamento rápido de renda/gasto com prévia da sobra e desfazer
- Contas fixas com marcação de paga mês a mês
- Caixinhas separadas: **Reserva**, **Giro de Testes** e **Vakaaly**
- Teto mensal de testes de mesas proprietárias e caixa para 5 testes
- Semáforo **"Posso comprar um teste?"**: grana em mãos, contas pagas, reserva separada, teto e sobra positiva
- Saque de Funded com distribuição simulável entre reserva e reposição de testes
- Extrato agrupado por dia, exportar CSV e backup JSON
- Revisão de 2 minutos e metas (assinantes Premium, norte pessoal)
- Responsivo de verdade: celular com navegação inferior, notebook e monitor grande com barra lateral e colunas
- Modo escuro automático e respeito a "reduzir movimento"

## Como rodar

É HTML/CSS/JS puro, sem build. Abra `index.html` no navegador ou sirva a pasta:

```bash
python3 -m http.server 8000
# depois abra http://localhost:8000
```

## Publicar na Vercel

1. Importe este repositório na Vercel (Add New → Project → Import).
2. Framework Preset: **Other**. Sem build command e sem output directory (raiz do projeto).
3. Deploy. Cada push na `main` publica uma versão nova.

## Como app no celular

Abra o link publicado no Safari/Chrome do celular → Compartilhar → **Adicionar à Tela de Início**. Fica com ícone e abre em tela cheia.

## Dados e privacidade

- Nesta versão os dados ficam **apenas no navegador** (`localStorage`): sem login, sem sincronia entre aparelhos e sem conexão bancária.
- Começa vazio. A demonstração opcional usa valores de exemplo claramente rotulados.
- Use **Revisão → Backup JSON** para guardar uma cópia e importar depois.
- Não coloque dados pessoais reais em arquivos do repositório: ele é público.

## Estrutura

```text
index.html              estrutura e navegação
styles.css              HUD responsivo (celular, notebook, monitor grande)
app.js                  estado, cálculos e interações
manifest.webmanifest    instalação como app
icon.svg                ícone
```

## Próximos passos possíveis

Login + banco para sincronizar entre celular e computador, importação OFX/CSV do banco e alertas de vencimento. Conexão bancária automática (Open Finance) só com provedor regulado e custo por usuário — nunca pedindo senha de banco.
