// CORREÇÃO: Nova URL do seu backend no Render
const URL_BACKEND = 'https://backend-iaformula1.onrender.com';

document.addEventListener('DOMContentLoaded', () => {
    let socket = null;

    const chatBox = document.getElementById('chat-box');
    const messageInput = document.getElementById('message-input');
    const sendButton = document.getElementById('send-button');
    const connectionStatus = document.getElementById('connection-status');
    const statusDot = document.getElementById('status-dot');
    const iniciarBtn = document.getElementById('iniciarBtn');
    const encerrarBtn = document.getElementById('encerrarBtn');
    const limparBtn = document.getElementById('limparBtn');

    let userSessionId = null;

    // Função corrigida para renderizar as caixas de mensagem visíveis
    function addMessageToChat(sender, text, type = 'normal') {
        const wrapperDiv = document.createElement('div');
        wrapperDiv.classList.add('flex', 'flex-col', 'w-full');

        const messageDiv = document.createElement('div');
        messageDiv.classList.add('max-w-[85%]', 'md:max-w-[75%]', 'rounded-2xl', 'p-3.5', 'text-sm', 'shadow-sm', 'leading-relaxed', 'text-white');

        const nameLabel = document.createElement('span');
        nameLabel.classList.add('text-[11px]', 'font-bold', 'uppercase', 'tracking-widest', 'mb-1', 'block');

        if (sender.toLowerCase() === 'user') {
            wrapperDiv.classList.add('items-end');
            messageDiv.classList.add('bg-neutral-800', 'rounded-tr-none', 'border', 'border-neutral-700/50');
            nameLabel.classList.add('text-neutral-400', 'text-right');
            sender = 'Você';
        } else if (sender.toLowerCase() === 'bot') {
            wrapperDiv.classList.add('items-start');
            messageDiv.classList.add('bg-neutral-900', 'rounded-tl-none', 'border', 'border-red-900/30');
            nameLabel.classList.add('text-red-400');
            sender = '🏎️ PaddockBot';
        } else {
            wrapperDiv.classList.add('items-center', 'my-2');
            messageDiv.classList.add('bg-neutral-900/80', 'text-neutral-300', 'text-xs', 'py-1.5', 'px-4', 'rounded-full', 'border', 'border-neutral-800');
            nameLabel.remove();
        }

        if (type === 'error') {
            wrapperDiv.classList.add('items-center', 'my-2');
            messageDiv.className = 'max-w-[85%] rounded-xl p-3 text-xs bg-red-950/50 text-red-400 border border-red-900/40 font-mono';
            if(nameLabel.parentNode) nameLabel.remove();
            sender = 'Erro de Telemetria';
        }

        if (sender && type === 'normal') {
            nameLabel.textContent = sender;
            wrapperDiv.appendChild(nameLabel);
        }

        const textSpan = document.createElement('div');
        textSpan.classList.add('markdown-content', 'text-neutral-200'); // Garante que a cor do texto herde claro
        
        if (type === 'normal') {
            textSpan.innerHTML = marked.parse(text);
        } else {
            textSpan.textContent = text;
        }
        
        messageDiv.appendChild(textSpan);
        wrapperDiv.appendChild(messageDiv);
        chatBox.appendChild(wrapperDiv);
        
        chatBox.scrollTop = chatBox.scrollHeight;
    }

    // Inicialização da conexão via WebSockets
    function iniciarConversa() {
        if (socket && socket.connected) return;

        socket = io(URL_BACKEND);

        socket.on('connect', () => {
            console.log('Conectado ao servidor Socket.IO! SID:', socket.id);
            connectionStatus.textContent = 'No Paddock';
            connectionStatus.className = 'text-xs font-bold uppercase tracking-wider text-emerald-400';
            statusDot.className = 'h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-md shadow-emerald-500/50';
            
            addMessageToChat('Status', 'Conexão estabelecida com a garagem oficial.', 'status');
            setChatEnabled(true);
        });

        socket.on('disconnect', () => {
            console.log('Desconectado do servidor Socket.IO.');
            connectionStatus.textContent = 'Desconectado';
            connectionStatus.className = 'text-xs font-bold uppercase tracking-wider text-neutral-500';
            statusDot.className = 'h-2.5 w-2.5 rounded-full bg-neutral-600';
            
            addMessageToChat('Status', 'Rádio desligado. Conexão perdida ou encerrada.', 'status');
            setChatEnabled(false);
        });

        socket.on('status_conexao', (data) => {
            if (data.session_id) {
                userSessionId = data.session_id;
            }
        });

        socket.on('nova_mensagem', (data) => {
            addMessageToChat(data.remetente, data.texto);
        });

        socket.on('erro', (data) => {
            addMessageToChat('Erro', data.erro, 'error');
        });
    }

    // Rotina de encerramento manual
    function encerrarConversa() {
        if (socket && socket.connected) {
            socket.disconnect();
            setChatEnabled(false);
            addMessageToChat('Status', 'Conexão de telemetria abortada pelo usuário.', 'status');
        }
    }

    // Limpeza da tela/visão do piloto
    function limparTela() {
        chatBox.innerHTML = '';
        addMessageToChat('Status', 'Histórico de tela limpo.', 'status');
    }

    // Encaminhamento de pacotes ao servidor back-end
    function sendMessageToServer() {
        const messageText = messageInput.value.trim();
        if (messageText === '') return;

        if (socket && socket.connected) {
            addMessageToChat('user', messageText);
            socket.emit('enviar_mensagem', { mensagem: messageText });
            messageInput.value = '';
            messageInput.focus();
        } else {
            addMessageToChat('Erro', 'Comunicação impossibilitada. Ligue o rádio (Iniciar).', 'error');
        }
    }

    // Triggers / Escuta de Eventos dos Componentes
    iniciarBtn.addEventListener('click', iniciarConversa);
    encerrarBtn.addEventListener('click', encerrarConversa);
    limparBtn.addEventListener('click', limparTela);
    sendButton.addEventListener('click', sendMessageToServer);

    messageInput.addEventListener('keypress', (event) => {
        if (event.key === 'Enter') {
            sendMessageToServer();
        }
    });
});