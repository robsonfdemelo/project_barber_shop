# Filip’s Barbearia

Aplicação Next.js com Prisma e PostgreSQL. Para reservar, o cliente escolhe o serviço e o horário e informa nome e WhatsApp com DDD. A aplicação valida o formato do telefone, sem enviar mensagens ou verificar a posse do número.

## Desenvolvimento local

Configure DATABASE_URL em .env para um PostgreSQL local vazio e exclusivo de desenvolvimento. Não são necessárias credenciais do Google. Execute na raiz do projeto em um clone com Git.

```sh
npm ci
npx prisma generate
npx prisma db push
npm run dev
```

Abra http://localhost:3000. A primeira reserva cria a Filip’s e o serviço selecionado automaticamente. Não rode o seed antigo de demonstração. Até configurar os preços, o sistema grava zero como valor provisório e oculta esse valor na tela.

## Bancos já existentes

As migrações 20240427200406 e 20240722004016 são idênticas. Por isso a inicialização acima usa db push em banco vazio. Confira o histórico de migrações e faça backup antes de atualizar um banco existente. A migração 20261218000000_guest_booking pressupõe o esquema anterior com as tabelas de autenticação. Ela mantém os dados anteriores e permite reservas sem userId. Não execute reset em um banco com reservas.

## Consultas e cancelamento

O navegador recebe um cookie HttpOnly válido por 180 dias. Em produção é necessário HTTPS. A aplicação guarda o hash do identificador na reserva. Quem usa o mesmo perfil do navegador pode consultar e cancelar reservas futuras nesse período. Se o cliente perder o cookie ou precisar alterar uma reserva antiga vinculada ao Google, deverá procurar a barbearia. Não existe recuperação pelo número informado.

A agenda atual considera um atendimento por horário por barbearia, das 8h às 18h, em intervalos de meia hora, no horário de Brasília. Antes de divulgar o link, configure os dados reais e os horários, prepare o acesso administrativo e teste o fluxo em celular.
