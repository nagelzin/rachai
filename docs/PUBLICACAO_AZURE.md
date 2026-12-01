# Publicação do Rachaí na Azure

Publicação em 16/11/2026, autorizada após a validação local do Pix.
Endereço: https://rachai.52.159.85.59.sslip.io

## Ambiente

- VM `vm-rachai`, grupo `rg-rachai`, região North Central US.
- Ubuntu 24.04 LTS x64, Standard B2als v2: 2 vCPUs, 4 GiB RAM.
- Disco Standard SSD de 64 GiB; swap de 2 GiB como apoio, sem substituir RAM.
- Docker Engine 29.10.0 e Compose 5.7.1.
- Diretório no servidor: `/home/azureuser/rachai`.
- Oracle Free Lite 23.26.0.0, Java 21 Temurin e Caddy, fixados por SHA-256.
- Frontend: build estático da versão local validada, incluindo interface e Pix.
- Credenciais próprias da publicação em `.env` privado, permissão 600, fora do Git.

`deploy/compose.yaml` é independente do Compose usado no desenvolvimento.
Somente Caddy publica portas 80/443. A API e o Oracle usam a rede Docker
172.30.54.0/24. O NSG limita SSH ao IP autorizado e permite o site ao público.
O Caddy termina HTTPS e sobrescreve os cabeçalhos encaminhados; o Tomcat confia
somente no IP interno desse proxy. Sessões usam Secure, HttpOnly e SameSite=Lax.
O certificado é renovado automaticamente enquanto DNS, VM e portas estiverem disponíveis.

A aplicação funciona sem o computador de desenvolvimento ligado. Esta instalação
em uma VM não tem alta disponibilidade nem sincronização entre bancos.

## Dados transferidos

Foi autorizada uma cópia dos dados locais, preservando contas, hashes de senha,
Pix, grupos, vínculos, despesas, parcelas, comprovantes e pagamentos.

| Tabela | Registros |
| --- | ---: |
| USUARIOS | 7 |
| GRUPOS | 7 |
| GRUPO_PARTICIPANTES | 12 |
| CONVITES | 7 |
| DESPESAS | 13 |
| DESPESA_PARTICIPANTES | 21 |
| COMPROVANTES | 1 |
| ACERTOS | 7 |

SHA-256 do snapshot inicial e da releitura integral na importação:
`3dbd6307e02f48d365ea189262b8bf332de7941902e0927aeb0a9cfbf38f2d97`.

O Data Pump da imagem Lite apresentou ausência de `libxdb.so` na exportação de
metadados e erro de `SYS.ALL_XML_TABLES` na importação. A solução adotada é o
utilitário `deploy/RachaiData.java`, usando o mesmo driver JDBC da aplicação.
Ele exporta uma transação de leitura consistente, preserva os tipos e os bytes
dos BLOBs, importa somente em tabelas vazias, verifica o conteúdo completo antes
do commit e ajusta as identidades para novas inclusões. Não executa DROP/TRUNCATE.
O formato `.data` é específico desse utilitário; não é um dump do Data Pump.

A estrutura é criada com `database/ddl.sql` e todas as migrações em ordem,
sem executar `database/inserts.sql` ao restaurar um backup. As chaves estrangeiras
permanecem habilitadas durante a transferência JDBC. Alterações posteriores no
banco público não aparecem no local, nem o inverso.

## Acesso e operação

No PowerShell deste computador:

```powershell
ssh -i "C:\Users\luca_\Downloads\rachai-ssh.pem" azureuser@52.159.85.59
```

Na VM:

```bash
cd ~/rachai
sudo docker compose ps
sudo docker compose logs --tail=80 api web
```

Os volumes `oracle-data`, `caddy-data` e `caddy-config` são persistentes. Os serviços
reiniciam com o Docker e após reinicialização da VM. A API espera o Oracle saudável;
o servidor web espera a porta da API ficar disponível. Essa checagem de porta não
substitui uma verificação funcional do sistema.

Para reiniciar a API após uma alteração de configuração:

```bash
cd ~/rachai
sudo docker compose up -d --force-recreate api web
```

Não utilizar `docker compose down -v`: isso remove volumes persistentes.
Não abrir 1521, 1522 ou 8081 no NSG para usar o site. Uma mudança do IP de origem
pode exigir atualizar a regra de SSH; o acesso público HTTPS não depende dessa regra.

## Backup

O script de backup é manual; não há agendamento automático nesta entrega.

```bash
cd ~/rachai
bash backup.sh
```

O resultado fica em `~/rachai/backups/rachai-<dataUTC>.data`, acompanhado de `.sha256`.
O diretório é privado. O utilitário usa o serviço Compose `transfer`, ativado somente
para manutenção, sem iniciar uma segunda API. Ele precisa de `RachaiData.class` e
`ojdbc.jar` em `~/rachai/tools`, já provisionados nesta entrega.

Copie backups periodicamente para fora da VM usando SCP, sem publicá-los em Git.
Eles contêm dados pessoais e hashes de senha. Conserve também a versão correspondente
do DDL, das migrações, do utilitário, do driver e da aplicação. Uma cópia apenas no
mesmo disco não protege contra a perda da VM/disco.

Exemplo de cópia para o computador, substituindo o nome pelo backup gerado:

```powershell
scp -i "C:\Users\luca_\Downloads\rachai-ssh.pem" azureuser@52.159.85.59:rachai/backups/NOME.data .
scp -i "C:\Users\luca_\Downloads\rachai-ssh.pem" azureuser@52.159.85.59:rachai/backups/NOME.data.sha256 .
Get-FileHash .\NOME.data -Algorithm SHA256
```

## Restauração em ambiente vazio

1. Preparar outra instância Oracle compatível, com volume novo e credenciais próprias.
2. Criar o usuário RACHAI e tablespace RACHAI_DATA; conceder CREATE SESSION e CREATE TABLE.
3. Executar o DDL e as migrações da versão do backup no schema RACHAI, sem inserts de exemplo.
4. Manter a API desligada; copiar o backup para o diretório privado `backups/` e conferir SHA-256.
5. Executar o comando abaixo e exigir `RESTORE_VERIFIED_SHA256` igual ao backup.
6. Iniciar API/web e conferir login, dados e comprovantes.

```bash
sudo docker compose --profile maintenance run --rm --no-deps transfer import /backups/NOME.data
sudo docker compose up -d api web
```

A restauração recusa tabelas com dados. Em caso de erro não se deve apagar o banco
existente para tentar novamente: investigar e usar um destino vazio isolado.
A conferência de dados ocorre antes do commit; o ajuste das identidades ocorre em
seguida. Se esse ajuste falhar, não iniciar a API até corrigir as sequências.

Para recompilar a ferramenta com Java 21:

```text
javac -d tools deploy/RachaiData.java
```

Copiar também o driver `ojdbc11-23.7.0.25.01.jar` da dependência do backend para
`tools/ojdbc.jar`. O backup não inclui usuários administrativos do Oracle, sessões
HTTP, certificados ou credenciais do ambiente; esses itens têm provisionamento próprio.

## Atualizações da aplicação

A primeira versão enviada está em `~/rachai/releases/20261116`; `rachai.jar` e `dist`
apontam para ela. Não há deploy automático por push nesta entrega.

Para atualizar, gerar o JAR e o build do frontend da versão desejada, guardar uma
nova pasta de release, fazer backup do banco, aplicar eventuais migrações revisadas,
apontar os links para a nova versão e recriar API/web. Não alterar o volume Oracle.
Manter a release anterior permite voltar o código; mudanças de schema exigem análise
própria de compatibilidade e não são revertidas somente trocando o JAR.

O pacote inicial transferido teve SHA-256
`4f9c07f1b7579e23f8c1a9b7c4700af15544a0d29bacc314952d1b42d42533c0`.
As configurações operacionais definitivas são as de `deploy/`, ajustadas após esse pacote.

## Validações da publicação

- Cópia integral dos dados e comprovante com comparação SHA-256 antes do commit.
- Aplicação iniciada com Hibernate `validate` e Oracle saudável.
- HTTPS público com certificado válido e redirecionamento HTTP.
- Cadastro, login, logout e inclusão/remoção de Pix pela interface pública.
- Conta nova sem acesso aos grupos existentes; acesso anônimo recusado.
- Gravação sem CSRF recusada; cookie Secure/HttpOnly/SameSite=Lax.
- Interface móvel de 375 px sem transbordamento horizontal e sem erros JavaScript.
- Conta temporária usada na verificação removida ao concluir.

Os testes da implementação já haviam passado localmente (91 backend e 15 frontend).
A publicação recebeu verificações próprias de integração; não é um teste de carga.

## Custos e limites

A assinatura estudantil tem crédito limitado. A estimativa exibida na criação foi
US$ 0,0376/h para computação, aproximadamente US$ 27,45 em 730 horas, além de disco,
IP e outros itens. Conferir o consumo real em Cost Management. O prazo de validade
do crédito não representa um ano inteiro de hospedagem gratuita.

Para interromper o consumo de computação quando não for usar, desalocar a VM pelo
portal Azure; disco e IP podem continuar cobrados. Isso tira o site do ar até reiniciar.
A disponibilidade do subdomínio depende do serviço sslip.io e do IP público atual.

Referências de infraestrutura: https://docs.docker.com/engine/install/ubuntu/,
https://caddyserver.com/docs/automatic-https e https://sslip.io/.

Backup público inicial verificado: `rachai-20261116T172638Z.data`. Uma cópia externa
à VM está em `.tools/deploy/backups/` neste computador, ignorada pelo Git.
O SHA-256 desse backup permaneceu igual ao snapshot inicial após remover a conta de teste.

