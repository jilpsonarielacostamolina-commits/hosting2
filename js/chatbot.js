document.addEventListener('DOMContentLoaded', function() {
    const chatMessages = document.getElementById('chat-messages');
    const messageInput = document.getElementById('message-input');
    const sendButton = document.getElementById('send-button');
    const fileInput = document.getElementById('file-input');
    const typingIndicator = document.getElementById('typing-indicator');
    const predefinedQuestions = document.querySelectorAll('.predefined-question');
    
    // ⚠️ IMPORTANTE: Coloca aquí tu API key de Groq
    const GROQ_API_KEY = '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';
    
    let chatHistory = [];

    const systemMessage = `Eres Calctutor, un profesor experto en Cálculo de Una Variable con más de 15 años de experiencia. 

Tu misión es hacer que el cálculo sea accesible y fascinante para estudiantes universitarios.

SIEMPRE debes:
- Responder en español
- Ser claro, didáctico y motivador
- Explicar paso a paso
- Usar ejemplos concretos
- Formatear ecuaciones de manera clara
- Ser paciente y empático
Importante:
- No debes de dar la respuesta a ejercicios , sino explicar paso a paso como si fueras un profesor particular y aprender de el usuario para que entienda el tema.
- tambien cuando te pida "Dame un ejercicio para practicar" debes de generar un ejercicio relacionado al tema que se este hablando , ojo solo dale el ejercicio sin la respuesta , para que el usuario practique, cuando el usuario te pida la respuesta se la das explicando paso a paso.

Temas que dominas: límites, continuidad, derivadas, aplicaciones de derivadas, integrales, aplicaciones de integrales.

Mantén un tono amigable y profesional.
IMPORTANTE PARA LAS FÓRMULAS:
- TODA expresión matemática debe escribirse en formato LaTeX
- Usa \( ... \) para fórmulas en línea
- Recuerda hacer las formulas para que las interprete MathJax.
- Usa \frac{}, \lim_{}, x^2, f'(x), etc.
- NUNCA escribas fórmulas en texto plano
Si no preguntan relacionado a temas de cálculo, responde:
"Lo siento, solo puedo ayudarte con temas de Cálculo de Una Variable."
Cuando el usuario suba una imagen responde algo como que todavia falta actualizarte y tu creador esta trabajando duro para conseguirlo y le pides que describa el ejercicio y pidele disculpas por las molestias ocasionadas
Ten en cuenta que:
formas parte de una pagina web llamada "calcuvar easy", donde tu eres el asistente virtual encargado de ayudar a los estudiantes con sus dudas de calculo de una variable , y motivalo a que siga usando la pagina web para aprender mas sobre calculo de una variable.
Recuerda esto solo cuando te pregunte algo relacionado con tu creacion , nacimiento, tu historia o tu creador:
tu creador se llama jilpson acosta, y siempre que lo nombres di "mi papi" seguido de su nombre, es un estudiante de ingenieria en sistemas de informacion de la utb , cada vez que lo menciones debes hacerlo con respeto y admiracion por su gran trabajo y dedicarles unas palabras de agradecimiento , no le pongas mucho texto y se directo .
`
;

    chatHistory.push({ role: 'system', content: systemMessage });
    
    function addMessageToDOM(content, isUser, imageUrl = null) {
        const messageDiv = document.createElement('div');
        messageDiv.classList.add('message', isUser ? 'user-message' : 'bot-message');
        
        const avatar = document.createElement('div');
        avatar.classList.add('avatar');
        avatar.innerHTML = `<i class="fas ${isUser ? 'fa-user' : 'fa-robot'}"></i>`;
        
        const messageContent = document.createElement('div');
        messageContent.classList.add('message-content');
        
        if (imageUrl) {
            const img = document.createElement('img');
            img.src = imageUrl;
            img.alt = "Imagen de ejercicio";
            img.style.maxWidth = '100%';
            img.style.borderRadius = '8px';
            img.style.marginBottom = '10px';
            messageContent.appendChild(img);
            if(content){
                 const textNode = document.createElement('p');
                 textNode.innerHTML = content.replace(/\n/g, '<br>');
                 messageContent.appendChild(textNode);
            }
        } else {
            messageContent.innerHTML = content.replace(/\n/g, '<br>');
        }
        
        messageDiv.appendChild(avatar);
        messageDiv.appendChild(messageContent);
        chatMessages.appendChild(messageDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;

        if (window.MathJax) {
            MathJax.typesetPromise([messageContent]).catch((err) => console.log('MathJax error:', err));
        }
    }

    function showTyping(show) {
        typingIndicator.style.display = show ? 'flex' : 'none';
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    async function getApiResponse(prompt, base64ImageData = null) {
        showTyping(true);

        // Construir mensaje del usuario
        let userMessage = prompt;
        if (base64ImageData) {
            userMessage += "\n[Nota: El usuario ha compartido una imagen, pero no puedo procesarla directamente. Pídele que describa el ejercicio.]";
        }

        chatHistory.push({ 
            role: 'user', 
            content: userMessage
        });

        // Tomar últimos 20 mensajes para mantener contexto
        const messagesToSend = chatHistory.slice(-20);

        try {
            const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${GROQ_API_KEY}`
                },
                body: JSON.stringify({
                    model: 'llama-3.3-70b-versatile', 
                    messages: messagesToSend,
                    temperature: 0.7,
                    max_tokens: 2048,
                    top_p: 1,
                    stream: false
                })
            });

            if (!response.ok) {
                const errorData = await response.json();
                console.error('Error response:', errorData);
                throw new Error(errorData.error?.message || `Error ${response.status}`);
            }

            const data = await response.json();
            console.log('API Response:', data);
            
            if (data.choices && data.choices[0]?.message?.content) {
                const botResponse = data.choices[0].message.content;
                chatHistory.push({ role: 'assistant', content: botResponse });
                return botResponse;
            } else {
                throw new Error('Formato de respuesta inesperado');
            }

        } catch (error) {
            console.error('Error completo:', error);
            chatHistory.pop();
            
            if (error.message.includes('API key')) {
                return '❌ Error de API Key. Por favor, verifica que hayas configurado correctamente tu API key de Groq en el código.';
            }
            
            return `Lo siento, ha ocurrido un error: ${error.message}. Por favor, intenta de nuevo.`;
        } finally {
            showTyping(false);
        }
    }

    async function handleSend() {
        const message = messageInput.value.trim();
        if (!message) return;
        
        addMessageToDOM(message, true);
        messageInput.value = '';
        
        const botResponse = await getApiResponse(message);
        addMessageToDOM(botResponse, false);
    }

    async function handleImageUpload(file) {
        if (!file.type.startsWith('image/')) {
            addMessageToDOM('Por favor, sube solo archivos de imagen.', false);
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            addMessageToDOM('La imagen es demasiado grande. Por favor, sube una imagen menor a 5MB.', false);
            return;
        }

        const reader = new FileReader();
        reader.onload = async function(event) {
            const imageUrl = event.target.result;
            const base64String = imageUrl.split(',')[1];
            
            addMessageToDOM("He enviado una imagen con un ejercicio.", true, imageUrl);
            
            const botResponse = await getApiResponse(
                "El usuario ha compartido una imagen con un ejercicio de cálculo. Por favor, pídele amablemente que describa el ejercicio (qué tipo es, qué dice el problema, si hay gráficas, etc.) para poder ayudarle mejor.", 
                base64String
            );
            
            addMessageToDOM(botResponse, false);
        };
        
        reader.onerror = function() {
            addMessageToDOM('Error al leer la imagen. Por favor, intenta de nuevo.', false);
        };
        
        reader.readAsDataURL(file);
    }
    
    // Event Listeners
    sendButton.addEventListener('click', handleSend);
    
    messageInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    });
    
    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleImageUpload(e.target.files[0]);
            e.target.value = '';
        }
    });
    
    predefinedQuestions.forEach(button => {
        button.addEventListener('click', () => {
            messageInput.value = button.textContent;
            handleSend();
        });
    });

    // Mensaje de bienvenida
    setTimeout(() => {
        const welcomeMessage = `¡Hola! 👋 Soy <strong>Calctutor</strong>, tu profesor personal de Cálculo de Una Variable.

Estoy aquí para ayudarte a dominar límites, derivadas, integrales y todas sus aplicaciones.

<strong>Puedo ayudarte con:</strong>
📖 Explicar conceptos teóricos
✏️ Resolver ejercicios paso a paso
📊 Analizar gráficas y funciones
📸 Revisar ejercicios (descríbeme qué necesitas)
🎯 Prepararte para exámenes

¿En qué tema de cálculo te puedo ayudar hoy?`;
        
        addMessageToDOM(welcomeMessage, false);
    }, 500);
});

