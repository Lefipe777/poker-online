# poker-online

# Resenhudos Poker Club

## Jogar em casa
Instale Node.js 22.18 ou mais novo no computador. Extraia o ZIP, abra o terminal na pasta e rode `npm start`. Não há pacotes para instalar. Abra http://localhost:3000 no computador. Na mesma rede Wi-Fi, os amigos usam http://IP-DO-COMPUTADOR:3000 no celular (no Windows, veja o IPv4 com ipconfig). Use o código da mesa ou o link gerado a partir do endereço da rede. Mantenha o terminal aberto. Cada jogador deve usar um navegador ou dispositivo próprio.

## Jogar pela internet
Para hospedar, use um serviço Node com HTTPS, uma instância, Node 22.18+ e comando npm start. O servidor lê PORT. As mesas desta versão Node ficam na memória e somem ao reiniciar. A versão Worker usa a variável DB vinculada ao D1. Apenas publicar o HTML em hospedagem estática não oferece o servidor das mesas.

## Regras da casa
Texas Hold'em sem limite. De 2 a 7 jogadores. Apenas fichas fictícias. O anfitrião adiciona e remove bots na sala ou em Jogadores entre mãos. Amigos entram nesses intervalos. Se o anfitrião sair pelo botão entre mãos, outro humano assume. Caso ele apenas feche a aba, deve voltar no mesmo navegador pelo código. A partida não é um torneio. Antes da primeira mão, o anfitrião define saldo (100 a 10.000), small blind, big blind (5 a 500) e tempo por vez (15 a 90 segundos). O saldo zerado é reposto na próxima mão. Não há dinheiro, compras ou prêmios.

Em Com poderes, gaste uma ação especial por mão antes da aposta. Visão lê a próxima carta da mesa. Troca usa uma carta diferente da reservada para a mesa. Espião revela uma carta aleatória que o rival tinha naquele momento. Os bots também podem usar Troca.

## Desenvolvimento
JavaScript nativo. index.html contém interface e ilustração SVG. engine.mjs controla baralho, ações e potes. api.mjs valida sessões e grava o estado por versão. build.mjs gera o Worker. local.mjs adapta o Worker ao servidor Node. Após npm start ou node build.mjs, use npm test.


A versão 2 também oferece Renovação (duas novas cartas), Radar (perfil das cartas do rival), Prisma (próximos dois naipes), Escudo (proteção contra Radar e Espião) e Tempo extra (+30 s). O relógio corre com menus abertos. Ao esgotar o tempo, o jogo dá mesa ou desiste se houver aposta a cobrir.

Em Combinações, veja as dez categorias em ordem e exemplos. Na mesa, o contorno verde marca a combinação e o traço azul identifica as cartas complementares. Ao revelar, o destaque da mesa acompanha o primeiro ganhador exibido. Para configurar o treino offline, selecione Montar mesa com bots e depois Editar. A partida rápida usa os valores padrão.

## Convidar a turma
Escolha Criar mesa, informe o apelido e copie o link da sala para o grupo. Os amigos entram pelo link ou pelo código de sete caracteres. Comece depois que todos entrarem. Se a partida já começou, novos jogadores entram no intervalo entre mãos.

Cada um pode enviar uma miniatura de perfil e alterá-la em Minha foto. O navegador recorta a foto antes de enviar. A miniatura fica no estado temporário da sala, visível a seus participantes. Compartilhe o convite apenas com quem deve entrar.

## Resenha Ou Morte!
Escolha o jogo na sala de jogos e crie uma sala. De duas a sete pessoas entram em uma chamada externa. O anfitrião inicia cada caso. O narrador lê o enigma e consulta a resposta sem compartilhar a tela. Os investigadores perguntam em voz alta. O narrador pode liberar duas pistas, decide se a teoria final resolve o caso e revela a resposta. O grupo ganha de um a três pontos por acerto. A narração gira a cada rodada e os dez casos saem em ordem aleatória sem repetição até acabar o baralho.
