document.addEventListener('DOMContentLoaded', () => {
    const currentPage = window.location.pathname.split('/').pop();

    // --- LÓGICA DO MENU ---
    const buildMenu = () => {
        const menuContainer = document.getElementById('menu-container');
        if (!menuContainer) return;

        const menuHTML = `
            <div class="bg-white p-2 rounded-xl border border-gray-200 mb-8 flex items-center justify-center space-x-2 md:space-x-4 flex-wrap">
                <button id="nav-solicitacao" class="py-2 px-4 font-medium rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-opacity-75 transition-colors duration-200">
                    Nova Solicitação
                </button>
                <button id="nav-visualizacao" class="py-2 px-4 font-medium rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-opacity-75 transition-colors duration-200">
                    Visualizar Solicitações
                </button>
                <button id="nav-aprovacao" class="py-2 px-4 font-medium rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-opacity-75 transition-colors duration-200">
                    Aprovação Gerência
                </button>
                <button id="nav-status" class="py-2 px-4 font-medium rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-opacity-75 transition-colors duration-200">
                    Minhas Solicitações
                </button>
            </div>
        `;
        menuContainer.innerHTML = menuHTML;

        const navSolicitacao = document.getElementById('nav-solicitacao');
        const navVisualizacao = document.getElementById('nav-visualizacao');
        const navAprovacao = document.getElementById('nav-aprovacao');
        const navStatus = document.getElementById('nav-status');

        if(navSolicitacao) navSolicitacao.addEventListener('click', () => window.location.href = 'solicitacao_viagem.html');
        if(navVisualizacao) navVisualizacao.addEventListener('click', () => window.location.href = 'visualizacao.html');
        if(navAprovacao) navAprovacao.addEventListener('click', () => window.location.href = 'aprovacao.html');
        if(navStatus) navStatus.addEventListener('click', () => window.location.href = 'status_solicitante.html');

        [navSolicitacao, navVisualizacao, navAprovacao, navStatus].forEach(nav => {
            if(nav) {
                nav.classList.add('bg-gray-200', 'text-gray-800');
                nav.classList.remove('bg-indigo-600', 'text-white');
            }
        });
        
        const activePage = ['solicitacao_viagem.html', ''].includes(currentPage) ? navSolicitacao :
                           currentPage === 'visualizacao.html' || currentPage === 'detalhes_cotacao.html' ? navVisualizacao :
                           currentPage === 'aprovacao.html' ? navAprovacao :
                           currentPage === 'status_solicitante.html' || currentPage === 'anexos.html' ? navStatus :
                           null;

        if (activePage) {
            activePage.classList.add('bg-indigo-600', 'text-white');
            activePage.classList.remove('bg-gray-200', 'text-gray-800');
        }
    };

    // --- FUNÇÕES GERAIS ---
    const showToast = (message, isSuccess = true) => {
        const toastId = 'toast-notification-global';
        let toast = document.getElementById(toastId);
        if(!toast){
            toast = document.createElement('div');
            toast.id = toastId;
            toast.className = 'fixed top-5 right-5 bg-green-500 text-white py-2 px-4 rounded-lg shadow-lg opacity-0 transform translate-y-10 transition-all duration-300 z-50';
            document.body.appendChild(toast);
        }
        
        toast.textContent = message;
        toast.classList.toggle('bg-green-500', isSuccess);
        toast.classList.toggle('bg-red-500', !isSuccess);
        toast.classList.remove('opacity-0', 'translate-y-10');
        setTimeout(() => {
            toast.classList.add('opacity-0', 'translate-y-10');
        }, 3000);
    };

    const getRequests = () => JSON.parse(localStorage.getItem('travelRequests')) || [];
    const saveRequests = (requests) => localStorage.setItem('travelRequests', JSON.stringify(requests));

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        const [year, month, day] = dateString.split('-');
        return `${day}/${month}/${year}`;
    };
    
    const updateRequestStatus = (requestId) => {
        let requests = getRequests();
        const reqIdx = requests.findIndex(r => r.id == requestId);
        if (reqIdx === -1) return;

        const request = requests[reqIdx];
        if (request.status !== 'Pendente') return;

        const approvedPassagem = request.cotacoes.some(q => q.type === 'passagem' && q.approved);
        const approvedHospedagem = request.cotacoes.some(q => q.type === 'hospedagem' && q.approved);

        if (approvedPassagem && approvedHospedagem) {
            request.status = 'Aprovado';
            saveRequests(requests);
            showToast('Viagem totalmente aprovada!');
        }
    };

    const calculateTotalCost = (cotacoes = []) => {
        const findBest = (arr) => arr.length ? arr.reduce((min, q) => parseFloat(q.value) < parseFloat(min.value) ? q : min) : null;
        
        const passagens = cotacoes.filter(q => q.type === 'passagem');
        const hospedagens = cotacoes.filter(q => q.type === 'hospedagem');
        const alimentacao = cotacoes.filter(q => q.type === 'alimentacao');
        const ajuda = cotacoes.filter(q => q.type === 'ajuda_complementar');
        
        const bestPassagem = findBest(passagens);
        const bestHospedagem = findBest(hospedagens);
        
        let total = 0;
        if(bestPassagem) total += parseFloat(bestPassagem.value);
        if(bestHospedagem) total += parseFloat(bestHospedagem.value);
        alimentacao.forEach(a => total += parseFloat(a.value));
        ajuda.forEach(a => total += parseFloat(a.value));
        
        return total;
    };


    // --- LÓGICA DA PÁGINA DE SOLICITAÇÃO ---
    if (currentPage === 'solicitacao_viagem.html' || currentPage === '') {
        const form = document.getElementById('travel-request-form');
        if(form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                const formData = new FormData(form);
                const newRequest = {
                    id: Date.now(),
                    franquia: formData.get('franquia'),
                    tipoVisita: formData.get('tipo-visita'),
                    colaborador: formData.get('colaborador'),
                    dataInicio: formData.get('data-inicio'),
                    dataFim: formData.get('data-fim'),
                    horario: formData.get('horario-sugerido'),
                    obs: formData.get('observacoes'),
                    prioridade: 'baixa',
                    status: 'Pendente',
                    cotacoes: []
                };
                const requests = getRequests();
                requests.push(newRequest);
                saveRequests(requests);
                form.reset();
                showToast('Solicitação enviada com sucesso!');
            });
        }
    }

    // --- LÓGICA DE MODAL DE COTAÇÃO (COMPARTILHADA) ---
    const quoteModal = document.getElementById('quote-modal');
    if (quoteModal) {
        const quoteTypeSelect = document.getElementById('quote-type');
        const passagemTipoSelect = document.getElementById('passagem-tipo');
        const terrestreTipoSelect = document.getElementById('passagem-terrestre-tipo');
        const calcularBtn = document.getElementById('calcular-reembolso-btn');

        const fields = {
            main: {
                passagem: document.getElementById('passagem-fields'),
                hospedagem: document.getElementById('hospedagem-fields'),
                alimentacao: document.getElementById('alimentacao-fields'),
                ajuda_complementar: document.getElementById('ajuda_complementar-fields')
            },
            passagem: {
                aerea: document.getElementById('passagem-aerea-fields'),
                terrestre: document.getElementById('passagem-terrestre-fields'),
            },
            terrestre: {
                onibus: null, 
                proprio: document.getElementById('transporte-proprio-fields')
            }
        };

        const toggleFields = (selection, fieldGroup) => {
            for (const key in fieldGroup) {
                if (fieldGroup[key]) {
                    fieldGroup[key].classList.toggle('hidden', key !== selection);
                }
            }
        };

        if(quoteTypeSelect) quoteTypeSelect.addEventListener('change', () => toggleFields(quoteTypeSelect.value, fields.main));
        if(passagemTipoSelect) passagemTipoSelect.addEventListener('change', () => toggleFields(passagemTipoSelect.value, fields.passagem));
        if(terrestreTipoSelect) terrestreTipoSelect.addEventListener('change', () => toggleFields(terrestreTipoSelect.value, fields.terrestre));
        
        if(calcularBtn) {
            calcularBtn.addEventListener('click', () => {
                const km = parseFloat(document.getElementById('transporte-km').value) || 0;
                const valorKm = parseFloat(document.getElementById('valor-km').value) || 0;
                if(km > 0 && valorKm > 0) {
                    const total = km * valorKm;
                    document.getElementById('quote-value').value = total.toFixed(2);
                }
            });
        }
    }

    // --- LÓGICA DA PÁGINA DE VISUALIZAÇÃO ---
    if (currentPage === 'visualizacao.html') {
        const requestsList = document.getElementById('requests-list');
        if(!requestsList) { buildMenu(); return; } 

        const noRequestsMessage = document.getElementById('no-requests-message');
        const editModal = document.getElementById('edit-modal');
        const editForm = document.getElementById('edit-form');
        const quoteForm = document.getElementById('quote-form');
        const cancelEditBtn = document.getElementById('cancel-edit');
        const cancelQuoteBtn = document.getElementById('cancel-quote');

        const filterAllBtn = document.getElementById('filter-all');
        const filterPendingBtn = document.getElementById('filter-pending');
        const filterApprovedBtn = document.getElementById('filter-approved');
        const filterArchivedBtn = document.getElementById('filter-archived');
        
        let currentFilter = 'all';

        const priorityColors = { baixa: 'bg-gray-400', media: 'bg-yellow-500', alta: 'bg-red-500' };
        const statusColors = {
            Pendente: 'bg-yellow-100 text-yellow-800',
            Aprovado: 'bg-green-100 text-green-800',
            Realizado: 'bg-cyan-100 text-cyan-800',
            'Não Realizado': 'bg-orange-100 text-orange-800',
            Rejeitado: 'bg-red-100 text-red-800',
            Arquivado: 'bg-gray-200 text-gray-600'
        };

        const renderRequests = () => {
            let requests = getRequests();
            
            if (currentFilter === 'pending') {
                requests = requests.filter(r => r.status === 'Pendente');
            } else if (currentFilter === 'approved') {
                requests = requests.filter(r => r.status === 'Aprovado');
            } else if (currentFilter === 'archived') {
                requests = requests.filter(r => r.status === 'Arquivado');
            }

            const priorityOrder = { alta: 3, media: 2, baixa: 1 };
            requests.sort((a, b) => (priorityOrder[b.prioridade] || 0) - (priorityOrder[a.prioridade] || 0));
            
            requestsList.innerHTML = '';
            noRequestsMessage.classList.toggle('hidden', requests.length > 0);

            requests.forEach(req => {
                const quotesHTML = (req.cotacoes || []).map(q => {
                    let quoteText = '';
                    switch(q.type) {
                        case 'passagem':
                            const passagemIcon = q.passagemTipo === 'aerea' ? '✈️' : '🚌';
                            quoteText = `${passagemIcon} Passagem: R$ ${parseFloat(q.value).toFixed(2)}`;
                            break;
                        case 'hospedagem': quoteText = `🏨 Hospedagem: R$ ${parseFloat(q.value).toFixed(2)}`; break;
                        case 'alimentacao': quoteText = `🍴 Alimentação: R$ ${parseFloat(q.value).toFixed(2)}`; break;
                        case 'ajuda_complementar': quoteText = `💰 Ajuda: R$ ${parseFloat(q.value).toFixed(2)}`; break;
                        default: quoteText = `Outro: R$ ${parseFloat(q.value).toFixed(2)}`;
                    }
                    
                    return `<div class="group p-2 border-l-2 border-gray-200 mt-2 text-xs text-gray-600 flex justify-between items-center">
                                <p class="font-bold">${quoteText}</p>
                            </div>`;
                }).join('');

                const hasQuotes = req.cotacoes && req.cotacoes.length > 0;
                const status = req.subStatus || req.status || 'Pendente';
                const isActionable = req.status === 'Pendente';
                
                let attachmentsHTML = '';
                const approvedPassagem = req.cotacoes.find(q => q.type === 'passagem' && q.approved);
                const approvedHospedagem = req.cotacoes.find(q => q.type === 'hospedagem' && q.approved);
                
                if (approvedPassagem || approvedHospedagem) {
                    attachmentsHTML += `<div class="mt-4 pt-4 border-t border-gray-200 space-y-2">`;
                    if (approvedPassagem) {
                        attachmentsHTML += `<div class="flex justify-between items-center text-sm"><p class="text-gray-${req.anexos?.passagem ? '700':'500'}">${req.anexos?.passagem ? `✓ Passagem: ${req.anexos.passagem}` : 'Anexar comprovativo da passagem.'}</p><button data-id="${req.id}" data-type="passagem" class="anexar-btn text-xs py-1 px-2 bg-blue-500 text-white rounded-md hover:bg-blue-600">Anexar</button></div>`;
                    }
                    if (approvedHospedagem) {
                        attachmentsHTML += `<div class="flex justify-between items-center text-sm"><p class="text-gray-${req.anexos?.hospedagem ? '700':'500'}">${req.anexos?.hospedagem ? `✓ Hospedagem: ${req.anexos.hospedagem}` : 'Anexar comprovativo da hospedagem.'}</p><button data-id="${req.id}" data-type="hospedagem" class="anexar-btn text-xs py-1 px-2 bg-blue-500 text-white rounded-md hover:bg-blue-600">Anexar</button></div>`;
                    }
                    attachmentsHTML += `</div>`;
                }


                let statusDisplay;
                if (req.status === 'Aprovado') {
                    statusDisplay = `
                        <select data-id="${req.id}" class="substatus-select text-xs font-bold rounded-full border-none focus:ring-0 ${statusColors[status] || statusColors['Aprovado']}" style="background-color: inherit; -webkit-appearance: none; -moz-appearance: none; appearance: none; padding-right: 1.5rem; background-image: url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%23000000%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22/%3E%3C/svg%3E'); background-position: right 0.5rem center; background-repeat: no-repeat; background-size: .65em auto;">
                            <option value="Aprovado" ${!req.subStatus || req.subStatus === 'Aprovado' ? 'selected' : ''}>Aprovado</option>
                            <option value="Realizado" ${req.subStatus === 'Realizado' ? 'selected' : ''}>Realizado</option>
                            <option value="Não Realizado" ${req.subStatus === 'Não Realizado' ? 'selected' : ''}>Não Realizado</option>
                        </select>
                    `;
                } else {
                     statusDisplay = `<span class="text-xs font-bold px-2 py-1 rounded-full ${statusColors[status] || statusColors['Pendente']}">${status}</span>`;
                }


                const requestElement = document.createElement('div');
                requestElement.className = 'border rounded-lg p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4';
                requestElement.innerHTML = `
                    <div class="flex-1 space-y-2 w-full">
                        <div class="flex items-center justify-between">
                            <div class="flex items-center gap-3">
                                <span id="priority-dot-${req.id}" class="h-3 w-3 rounded-full ${priorityColors[req.prioridade]}"></span>
                                <div>
                                    <p class="font-bold text-lg text-gray-800">${req.colaborador}</p>
                                    <p class="text-xs text-gray-400">ID: ${req.id}</p>
                                </div>
                            </div>
                            ${statusDisplay}
                        </div>
                        <p class="text-sm text-gray-600">${req.franquia} - ${req.tipoVisita}</p>
                        <p class="text-sm text-gray-500">De ${formatDate(req.dataInicio)} até ${formatDate(req.dataFim)}</p>
                        <div class="mt-2 w-full">${quotesHTML}</div>
                        ${attachmentsHTML}
                    </div>
                    <div class="flex items-center self-start md:self-center gap-2 w-full md:w-auto flex-wrap">
                        <select data-id="${req.id}" class="priority-select mt-1 block w-full md:w-auto px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm" ${!isActionable ? 'disabled' : ''}>
                            <option value="baixa" ${req.prioridade === 'baixa' ? 'selected' : ''}>Baixa</option>
                            <option value="media" ${req.prioridade === 'media' ? 'selected' : ''}>Média</option>
                            <option value="alta" ${req.prioridade === 'alta' ? 'selected' : ''}>Alta</option>
                        </select>
                        ${hasQuotes ? `<button data-id="${req.id}" class="details-btn py-2 px-4 bg-teal-500 text-white rounded-lg hover:bg-teal-600">Ver Cotações</button>` : ''}
                        <button data-id="${req.id}" class="quote-btn py-2 px-4 bg-purple-500 text-white rounded-lg hover:bg-purple-600" ${!isActionable ? 'disabled' : ''}>Cotação</button>
                        <button data-id="${req.id}" class="edit-btn py-2 px-4 bg-blue-500 text-white rounded-lg hover:bg-blue-600" ${!isActionable ? 'disabled' : ''}>Editar</button>
                        <button data-id="${req.id}" class="archive-btn p-2 text-gray-400 hover:text-gray-600 rounded-lg" title="Arquivar">
                            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 4H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-2m-4-1v8m0 0l3-3m-3 3L9 8m-5 5h14" /></svg>
                        </button>
                    </div>`;
                requestsList.appendChild(requestElement);
            });
        };
        
        if(requestsList) {
            requestsList.addEventListener('click', (e) => {
                const button = e.target.closest('button');
                if (!button || !button.dataset.id) return;
                
                const id = button.dataset.id;

                if (button.classList.contains('edit-btn')) {
                    const req = getRequests().find(r => r.id == id);
                    if(req && editModal) {
                        document.getElementById('edit-id').value = req.id;
                        document.getElementById('edit-colaborador').value = req.colaborador;
                        document.getElementById('edit-data-inicio').value = req.dataInicio;
                        document.getElementById('edit-data-fim').value = req.dataFim;
                        editModal.classList.remove('hidden');
                    }
                } else if (button.classList.contains('quote-btn')) {
                    if(quoteForm && quoteModal) {
                        quoteForm.reset();
                        document.getElementById('quote-id').value = id;
                        document.getElementById('editing-quote-id').value = '';
                        document.getElementById('quote-type').disabled = false;
                        quoteModal.classList.remove('hidden');
                    }
                } else if (button.classList.contains('details-btn')) {
                    window.location.href = `detalhes_cotacao.html?id=${id}`;
                } else if (button.classList.contains('archive-btn')) {
                     if (confirm('Tem certeza que deseja arquivar esta solicitação?')) {
                        let requests = getRequests();
                        const idx = requests.findIndex(r => r.id == id);
                        if (idx !== -1) {
                            requests[idx].status = 'Arquivado';
                            saveRequests(requests);
                            renderRequests();
                            showToast('Solicitação arquivada.', false);
                        }
                    }
                } else if (button.classList.contains('anexar-btn')) {
                    const type = button.dataset.type;
                    const fileName = prompt(`Digite o nome do arquivo para ${type} (ex: ticket.pdf):`);
                    if(fileName) {
                        let requests = getRequests();
                        const reqIdx = requests.findIndex(r => r.id == id);
                        if(reqIdx !== -1) {
                            if(!requests[reqIdx].anexos) requests[reqIdx].anexos = {};
                            requests[reqIdx].anexos[type] = fileName;
                            saveRequests(requests);
                            renderRequests();
                            showToast('Anexo adicionado!');
                        }
                    }
                }
            });

            requestsList.addEventListener('change', (e) => {
                const target = e.target;
                if (target.classList.contains('priority-select')) {
                    const id = target.dataset.id;
                    const newPriority = target.value;
                    let requests = getRequests();
                    const idx = requests.findIndex(r => r.id == id);
                    if(idx !== -1) {
                        requests[idx].prioridade = newPriority;
                        saveRequests(requests);
                        renderRequests();
                        showToast('Prioridade atualizada!');
                    }
                } else if (target.classList.contains('substatus-select')) {
                    const id = target.dataset.id;
                    const newSubStatus = target.value;
                    let requests = getRequests();
                    const idx = requests.findIndex(r => r.id == id);
                    if(idx !== -1) {
                        requests[idx].subStatus = newSubStatus;
                        saveRequests(requests);
                        renderRequests();
                        showToast('Status da realização atualizado!');
                    }
                }
            });
        }

        if(editForm) {
            editForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const id = document.getElementById('edit-id').value;
                let requests = getRequests();
                const idx = requests.findIndex(r => r.id == id);
                if(idx !== -1) {
                    requests[idx].colaborador = document.getElementById('edit-colaborador').value;
                    requests[idx].dataInicio = document.getElementById('edit-data-inicio').value;
                    requests[idx].dataFim = document.getElementById('edit-data-fim').value;
                    saveRequests(requests);
                    if(editModal) editModal.classList.add('hidden');
                    renderRequests();
                    showToast('Solicitação atualizada com sucesso!');
                }
            });
        }

        if(quoteForm) {
            quoteForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const id = document.getElementById('quote-id').value;
                
                let quoteData = { quoteId: Date.now() + Math.random() };
                quoteData.type = document.getElementById('quote-type').value;
                quoteData.value = document.getElementById('quote-value').value;

                if (quoteData.type === 'passagem') {
                    quoteData.passagemTipo = document.getElementById('passagem-tipo').value;
                    if (quoteData.passagemTipo === 'aerea') {
                        quoteData.dataIda = document.getElementById('passagem-data-ida').value;
                        quoteData.horarioIda = document.getElementById('passagem-horario-ida').value;
                        quoteData.dataVolta = document.getElementById('passagem-data-volta').value;
                        quoteData.horarioVolta = document.getElementById('passagem-horario-volta').value;
                        quoteData.agencia = document.getElementById('passagem-agencia').value;
                        quoteData.companhia = document.getElementById('passagem-companhia').value;
                        quoteData.detalhes = document.getElementById('passagem-detalhes').value;
                    } else { // terrestre
                        quoteData.terrestreTipo = document.getElementById('passagem-terrestre-tipo').value;
                        quoteData.detalhes = document.getElementById('terrestre-observacao').value;
                        if (quoteData.terrestreTipo === 'proprio') {
                            quoteData.km = document.getElementById('transporte-km').value;
                            quoteData.valorKm = document.getElementById('valor-km').value;
                        }
                    }
                } else if (quoteData.type === 'hospedagem') {
                    quoteData.hotel = document.getElementById('hospedagem-hotel').value;
                    quoteData.diarias = document.getElementById('hospedagem-diarias').value;
                    quoteData.detalhes = document.getElementById('hospedagem-detalhes').value;
                } else if (quoteData.type === 'alimentacao') {
                    quoteData.detalhes = document.getElementById('alimentacao-detalhes').value;
                } else if (quoteData.type === 'ajuda_complementar') {
                    quoteData.detalhes = document.getElementById('ajuda_complementar-detalhes').value;
                }

                let requests = getRequests();
                const idx = requests.findIndex(r => r.id == id);
                if(idx !== -1) {
                    if (!requests[idx].cotacoes) requests[idx].cotacoes = [];
                    requests[idx].cotacoes.push(quoteData);
                    saveRequests(requests);
                }

                quoteForm.reset();
                if(quoteModal) quoteModal.classList.add('hidden');
                renderRequests();
                showToast('Cotação adicionada com sucesso!');
            });
        }
        
        const updateFilterButtons = () => {
            const buttons = [filterAllBtn, filterPendingBtn, filterApprovedBtn, filterArchivedBtn];
            buttons.forEach(btn => {
                if(btn) {
                    btn.classList.remove('bg-indigo-600', 'text-white');
                    btn.classList.add('bg-gray-200', 'text-gray-800');
                }
            });

            const activeBtn = currentFilter === 'all' ? filterAllBtn : 
                              currentFilter === 'pending' ? filterPendingBtn : 
                              currentFilter === 'approved' ? filterApprovedBtn : filterArchivedBtn;
            
            if(activeBtn) {
                activeBtn.classList.add('bg-indigo-600', 'text-white');
                activeBtn.classList.remove('bg-gray-200', 'text-gray-800');
            }
        };
        
        if(filterAllBtn) filterAllBtn.addEventListener('click', () => { currentFilter = 'all'; updateFilterButtons(); renderRequests(); });
        if(filterPendingBtn) filterPendingBtn.addEventListener('click', () => { currentFilter = 'pending'; updateFilterButtons(); renderRequests(); });
        if(filterApprovedBtn) filterApprovedBtn.addEventListener('click', () => { currentFilter = 'approved'; updateFilterButtons(); renderRequests(); });
        if(filterArchivedBtn) filterArchivedBtn.addEventListener('click', () => { currentFilter = 'archived'; updateFilterButtons(); renderRequests(); });
        
        if(cancelEditBtn) cancelEditBtn.addEventListener('click', () => editModal.classList.add('hidden'));
        if(cancelQuoteBtn) cancelQuoteBtn.addEventListener('click', () => {
            if(quoteModal) quoteModal.classList.add('hidden');
            if(quoteForm) quoteForm.reset();
        });
        
        renderRequests();
        updateFilterButtons();
    }

    // --- LÓGICA DA PÁGINA DE DETALHES DA COTAÇÃO ---
    if (currentPage === 'detalhes_cotacao.html') {
        const urlParams = new URLSearchParams(window.location.search);
        const requestId = urlParams.get('id');
        
        const quoteModal = document.getElementById('quote-modal');
        const quoteForm = document.getElementById('quote-form');
        const cancelQuoteBtn = document.getElementById('cancel-quote');
        const quoteTypeSelect = document.getElementById('quote-type');
        
        const renderDetailsPage = () => {
            const request = getRequests().find(r => r.id == requestId);

            const requestInfo = document.getElementById('request-info');
            const passagensList = document.getElementById('passagens-list');
            const hospedagensList = document.getElementById('hospedagens-list');
            const alimentacaoList = document.getElementById('alimentacao-list');
            const ajudaList = document.getElementById('ajuda-list');
            const summaryContent = document.getElementById('summary-content');

            if (request && requestInfo && passagensList && hospedagensList && alimentacaoList && ajudaList && summaryContent) {
                const status = request.status || 'Pendente';
                const isActionable = status === 'Pendente';

                requestInfo.innerHTML = `
                    <h1 class="text-2xl font-bold text-gray-800">${request.colaborador}</h1>
                    <p class="text-sm text-gray-500">ID da Viagem: ${request.id}</p>
                    <p class="mt-2">${request.franquia} - ${request.tipoVisita}</p>
                    <p>Período de ${formatDate(request.dataInicio)} a ${formatDate(request.dataFim)}</p>
                `;

                const { cotacoes } = request;
                const passagens = cotacoes.filter(q => q.type === 'passagem');
                const hospedagens = cotacoes.filter(q => q.type === 'hospedagem');
                const alimentacao = cotacoes.filter(q => q.type === 'alimentacao');
                const ajudas = cotacoes.filter(q => q.type === 'ajuda_complementar');

                const findBest = (arr) => arr.length ? arr.reduce((min, q) => parseFloat(q.value) < parseFloat(min.value) ? q : min) : null;
                
                const bestPassagem = findBest(passagens);
                const bestHospedagem = findBest(hospedagens);

                const renderQuote = (q, isBest = false) => {
                    const approvedClass = q.approved ? 'border-green-500 border-2' : 'border';
                    const approvedBadge = q.approved ? '<span class="absolute top-0 right-0 bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-bl-lg">Aprovado</span>' : '';
                    const bestBadge = isBest && !q.approved ? '<span class="absolute top-0 right-0 bg-yellow-500 text-white text-xs font-bold px-2 py-1 rounded-bl-lg">Melhor Preço</span>' : '';

                    const actionButtons = isActionable ? `
                        <div class="absolute bottom-2 right-2 flex gap-2">
                            ${!q.approved ? `<button data-quote-id="${q.quoteId}" data-quote-type="${q.type}" class="approve-quote-btn text-green-400 hover:text-green-600" title="Aprovar esta cotação"><svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" /></svg></button>` : ''}
                            <button data-quote-id="${q.quoteId}" class="edit-quote-btn text-blue-400 hover:text-blue-600" title="Editar"><svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L14.732 3.732z" /></svg></button>
                            <button data-quote-id="${q.quoteId}" class="delete-quote-btn text-red-400 hover:text-red-600" title="Excluir"><svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                        </div>
                    ` : '';

                    let detailsHTML = '';
                    if (q.type === 'passagem') {
                        if (q.passagemTipo === 'aerea') {
                            detailsHTML = `<p class="text-sm font-semibold text-gray-700">✈️ ${q.companhia || 'N/A'} - ${q.agencia || 'N/A'}</p><div class="text-sm text-gray-600 mt-1"><p><strong>Ida:</strong> ${formatDate(q.dataIda)} às ${q.horarioIda||'N/A'}</p><p><strong>Volta:</strong> ${formatDate(q.dataVolta)} às ${q.horarioVolta||'N/A'}</p></div>`;
                        } else {
                            detailsHTML = `<p class="text-sm font-semibold text-gray-700">🚌 ${q.terrestreTipo === 'onibus' ? 'Ônibus' : 'Transporte Próprio'}</p>`;
                        }
                    } else if (q.type === 'hospedagem') {
                        detailsHTML = `<p class="text-sm font-semibold text-gray-700">🏨 ${q.hotel || 'N/A'} (${q.diarias || 'N/A'} diárias)</p>`;
                    } else if (q.type === 'alimentacao') {
                        detailsHTML = `<p class="text-sm font-semibold text-gray-700">🍴 Alimentação</p>`;
                    } else if (q.type === 'ajuda_complementar') {
                        detailsHTML = `<p class="text-sm font-semibold text-gray-700">💰 Ajuda Complementar</p>`;
                    }

                    return `<div class="bg-white rounded-lg p-4 shadow-sm relative ${approvedClass}">
                                ${approvedBadge}${bestBadge} ${actionButtons}
                                <p class="font-bold text-lg">R$ ${parseFloat(q.value).toFixed(2)}</p>
                                ${detailsHTML}
                                <p class="text-xs italic text-gray-500 mt-2">${q.detalhes || ''}</p>
                            </div>`;
                };

                passagensList.innerHTML = passagens.map(p => renderQuote(p, p === bestPassagem)).join('') || '<p class="text-gray-500">Nenhuma cotação de passagem.</p>';
                hospedagensList.innerHTML = hospedagens.map(h => renderQuote(h, h === bestHospedagem)).join('') || '<p class="text-gray-500">Nenhuma cotação de hospedagem.</p>';
                alimentacaoList.innerHTML = alimentacao.map(a => renderQuote(a)).join('') || '<p class="text-gray-500">Nenhuma cotação de alimentação.</p>';
                ajudaList.innerHTML = ajudas.map(a => renderQuote(a)).join('') || '<p class="text-gray-500">Nenhuma cotação de ajuda.</p>';
                
                const approvedQuotes = request.cotacoes.filter(q => q.approved);
                const total = approvedQuotes.reduce((sum, q) => sum + parseFloat(q.value), 0);
                summaryContent.innerHTML = approvedQuotes.map(q => {
                    let typeLabel = '';
                     switch(q.type){
                        case 'passagem': typeLabel = '✈️ Passagem'; break;
                        case 'hospedagem': typeLabel = '🏨 Hospedagem'; break;
                        case 'alimentacao': typeLabel = '🍴 Alimentação'; break;
                        case 'ajuda_complementar': typeLabel = '💰 Ajuda'; break;
                    }
                    return `<div class="mb-2"><p class="font-semibold text-gray-700">${typeLabel}: R$ ${parseFloat(q.value).toFixed(2)}</p></div>`;
                }).join('') + `<div class="border-t pt-4 mt-4"><p class="text-lg font-bold">Custo Total Aprovado: R$ ${total.toFixed(2)}</p></div>`;

            } else {
                if(requestInfo) requestInfo.innerHTML = '<p class="text-center text-red-500">Erro: Solicitação não encontrada.</p>';
            }
        };

        document.body.addEventListener('click', e => {
            const button = e.target.closest('button');
            if(!button) return;

            const quoteId = button.dataset.quoteId;

            if (button.classList.contains('delete-quote-btn')) {
                // ... (delete logic unchanged)
            } else if(button.classList.contains('edit-quote-btn')) {
                // ... (edit logic unchanged)
            } else if(button.classList.contains('approve-quote-btn')) {
                const quoteType = button.dataset.quoteType;
                let requests = getRequests();
                const reqIdx = requests.findIndex(r => r.id == requestId);
                if (reqIdx !== -1) {
                    requests[reqIdx].cotacoes.forEach(q => {
                        if (q.type === quoteType) q.approved = false;
                    });
                    const quoteToApprove = requests[reqIdx].cotacoes.find(q => q.quoteId == quoteId);
                    if(quoteToApprove) quoteToApprove.approved = true;
                    
                    saveRequests(requests);
                    updateRequestStatus(requestId);
                    renderDetailsPage();
                    showToast('Cotação aprovada!');
                }
            }
        });

        if(quoteForm) {
            quoteForm.addEventListener('submit', (e) => {
                e.preventDefault();
                // ... (form submission unchanged)
                renderDetailsPage();
                showToast('Cotação atualizada com sucesso!');
            });
        }
        
        if(cancelQuoteBtn) cancelQuoteBtn.addEventListener('click', () => {
            if(quoteModal) quoteModal.classList.add('hidden');
            if(quoteForm) quoteForm.reset();
        });

        renderDetailsPage();
    }

    // --- LÓGICA DA PÁGINA DE APROVAÇÃO (AGORA OBSOLETA) ---
    if (currentPage === 'aprovacao.html') {
       const approvalContainer = document.querySelector('main');
       if (approvalContainer) {
            approvalContainer.innerHTML = `<h1 class="text-2xl font-bold text-gray-800 mb-6">Aprovação de Solicitações</h1><p class="text-center py-12 text-gray-500">A aprovação agora é feita individualmente para cada cotação na tela de "Detalhes da Cotação", acessível através de "Visualizar Solicitações".</p>`;
       }
    }

    // --- LÓGICA DA PÁGINA DE STATUS DO SOLICITANTE ---
    if (currentPage === 'status_solicitante.html') {
        const searchForm = document.getElementById('colaborador-search-form');
        const statusList = document.getElementById('status-list');
        const noConsultantMessage = document.getElementById('no-consultant-message');

        const renderStatus = (colaboradorName) => {
            const requests = getRequests().filter(r => r.colaborador.toLowerCase().includes(colaboradorName.toLowerCase()));
            if(!statusList || !noConsultantMessage) return;
            
            statusList.innerHTML = '';
            noConsultantMessage.classList.add('hidden');

            if (requests.length === 0) {
                statusList.innerHTML = `<p class="text-center text-gray-500">Nenhuma solicitação encontrada para "${colaboradorName}".</p>`;
                return;
            }

            requests.forEach(req => {
                const approvedPassagem = req.cotacoes.find(q => q.type === 'passagem' && q.approved);
                const approvedHospedagem = req.cotacoes.find(q => q.type === 'hospedagem' && q.approved);
                const approvedAlimentacao = req.cotacoes.filter(q => q.type === 'alimentacao' && q.approved);
                const approvedAlimentacaoTotal = approvedAlimentacao.reduce((sum, q) => sum + parseFloat(q.value), 0);

                const total = calculateTotalCost(req.cotacoes, true);
                const totalDisplayHTML = req.status === 'Aprovado' ? 
                    `<span class="font-bold text-xl text-indigo-600">R$ ${total.toFixed(2)}</span>` : 
                    `<span class="font-semibold text-gray-500">Aguardando Aprovação</span>`;

                // --- Timeline Logic ---
                const steps = {
                    sent: { text: "Solicitação Enviada", sub: new Date(req.id).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }), status: 'completed' },
                    quoted: { text: "Cotação Realizada", sub: "Preços sendo verificados.", status: 'pending' },
                    approval: { text: "Aguardando Aprovação Final", sub: "Sua solicitação está com o gestor.", status: 'pending' },
                    finished: { text: "Viagem Aprovada e Agendada", sub: "", status: 'pending' }
                };

                const hasQuotes = req.cotacoes && req.cotacoes.length > 0;
                if (hasQuotes) {
                    steps.quoted.status = 'completed';
                    if (req.status === 'Pendente') steps.approval.status = 'current';
                } else {
                    if (req.status === 'Pendente') steps.quoted.status = 'current';
                }

                if (req.status !== 'Pendente') {
                    steps.approval.status = 'completed';
                    steps.finished.status = 'current';
                }
                
                if (req.status === 'Aprovado') {
                    steps.finished.text = 'Viagem Aprovada e Agendada';
                    steps.finished.status = 'completed';
                } else if (req.status === 'Rejeitado') {
                    steps.finished.text = 'Viagem Rejeitada';
                    steps.finished.status = 'rejected';
                } else if (req.status === 'Arquivado' || req.status === 'Cancelado') {
                    steps.quoted.status = hasQuotes ? 'completed' : 'pending';
                    steps.approval.status = 'pending';
                    steps.finished.text = `Viagem ${req.status}`;
                    steps.finished.status = 'canceled';
                }

                const statusElement = document.createElement('div');
                statusElement.className = 'border-t pt-8';
                statusElement.innerHTML = `
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <div class="md:col-span-2">
                            <div class="p-6 rounded-lg border">
                                <h3 class="font-bold text-lg mb-6">Andamento da Solicitação</h3>
                                <div class="relative">
                                    <div class="absolute left-2.5 top-0 bottom-6 w-0.5 bg-gray-200"></div>
                                    ${Object.values(steps).map(step => {
                                        let icon;
                                        let titleClass = 'font-semibold text-gray-500';
                                        if (step.status === 'completed') {
                                            titleClass = 'font-semibold text-gray-800';
                                            icon = `<svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>`;
                                        } else if (step.status === 'current') {
                                            titleClass = 'font-semibold text-indigo-600';
                                            icon = `<div class="w-3 h-3 bg-indigo-600 rounded-full ring-4 ring-white"></div>`;
                                        } else if (step.status === 'rejected') {
                                            titleClass = 'font-semibold text-red-600';
                                            icon = `<svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>`;
                                        } else if (step.status === 'canceled') {
                                             titleClass = 'font-semibold text-gray-500 line-through';
                                             icon = `<svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M15 12H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>`;
                                        } else {
                                            icon = `<div class="w-3 h-3 bg-gray-300 rounded-full ring-4 ring-white"></div>`;
                                        }

                                        return `<div class="flex items-start mb-8 relative"><div class="w-6 h-6 flex items-center justify-center z-10 bg-white mr-4">${icon}</div><div><p class="${titleClass}">${step.text}</p><p class="text-xs text-gray-500">${step.sub}</p></div></div>`;
                                    }).join('')}
                                </div>
                            </div>
                            
                            ${ (approvedPassagem || approvedHospedagem || approvedAlimentacaoTotal > 0) ? `
                            <div class="p-6 rounded-lg border mt-8">
                                <h3 class="font-bold text-lg mb-4">Itens Aprovados</h3>
                                <div class="space-y-4">
                                    ${approvedPassagem ? `
                                    <div class="flex justify-between items-start p-4 rounded-lg bg-gray-50 border">
                                        <div>
                                            <p class="font-semibold">${approvedPassagem.passagemTipo === 'aerea' ? '✈️' : '🚌'} Passagem Aprovada</p>
                                            <p class="text-sm text-gray-600">${approvedPassagem.companhia || (approvedPassagem.terrestreTipo === 'onibus' ? 'Ônibus' : 'Transporte Próprio')}</p>
                                        </div>
                                    </div>` : ''}
                                    ${approvedHospedagem ? `
                                    <div class="flex justify-between items-center p-4 rounded-lg bg-gray-50 border">
                                        <div><p class="font-semibold">🏨 Hospedagem Aprovada</p><p class="text-sm text-gray-600">${approvedHospedagem.hotel || 'N/A'}</p></div>
                                    </div>` : ''}
                                     ${approvedAlimentacaoTotal > 0 ? `
                                    <div class="flex justify-between items-center p-4 rounded-lg bg-gray-50 border">
                                        <div><p class="font-semibold">🍴 Alimentação Aprovada</p></div>
                                        <p class="font-bold text-lg">R$ ${approvedAlimentacaoTotal.toFixed(2)}</p>
                                    </div>` : ''}
                                </div>
                            </div>` : ''}
                            
                             ${ req.anexos ? `
                             <div class="p-6 rounded-lg border mt-8">
                                <h3 class="font-bold text-lg mb-4">Anexos da Viagem</h3>
                                <div class="space-y-2 text-sm">
                                    ${req.anexos.passagem ? `<p>✓ Passagem: ${req.anexos.passagem}</p>` : ''}
                                    ${req.anexos.hospedagem ? `<p>✓ Hospedagem: ${req.anexos.hospedagem}</p>` : ''}
                                </div>
                             </div>
                            ` : ''}
                        </div>
                        <div class="p-6 rounded-lg border h-fit">
                            <h3 class="font-bold text-lg mb-4">Resumo da Viagem</h3>
                            <div class="space-y-3 text-sm">
                                <div class="flex justify-between"><span class="text-gray-500">Colaborador:</span><span class="font-semibold">${req.colaborador}</span></div>
                                <div class="flex justify-between"><span class="text-gray-500">Franquia:</span><span class="font-semibold">${req.franquia}</span></div>
                                <div class="flex justify-between"><span class="text-gray-500">Período:</span><span class="font-semibold">${formatDate(req.dataInicio)} a ${formatDate(req.dataFim)}</span></div>
                            </div>
                            <button data-id="${req.id}" class="manage-attachments-btn w-full mt-6 py-2 px-4 border border-indigo-500 text-indigo-500 rounded-lg hover:bg-indigo-50">Gerir Anexos</button>
                        </div>
                    </div>
                `;
                statusList.appendChild(statusElement);
            });
        };

        if(statusList){
            statusList.addEventListener('click', e => {
                if (e.target.closest('.manage-attachments-btn')) {
                    const id = e.target.closest('.manage-attachments-btn').dataset.id;
                    window.location.href = `anexos.html?id=${id}`;
                }
            });
        }
        
        if(searchForm) {
            searchForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const colaboradorName = document.getElementById('colaborador-name').value;
                if(colaboradorName) renderStatus(colaboradorName);
            });
        }
    }
    
    // --- LÓGICA DA PÁGINA DE ANEXOS ---
    if(currentPage === 'anexos.html') {
        const urlParams = new URLSearchParams(window.location.search);
        const requestId = urlParams.get('id');
        let request = getRequests().find(r => r.id == requestId);

        const requestInfo = document.getElementById('request-info');
        const attachmentsList = document.getElementById('attachments-list');
        const addAttachmentForm = document.getElementById('add-attachment-form');
        const backBtn = document.getElementById('back-to-status');
        const dropZone = document.getElementById('drop-zone');
        const fileInput = document.getElementById('attachment-file-input');
        const fileNameDisplay = document.getElementById('file-name-display');
        let selectedFile = null;
        
        const renderAnexos = () => {
            if (!request) {
                if (requestInfo) requestInfo.innerHTML = `<p class="text-red-500">Solicitação não encontrada.</p>`;
                return;
            }

            if (requestInfo) {
                requestInfo.innerHTML = `
                    <h1 class="text-xl font-bold text-gray-800">Anexos para Viagem de ${request.colaborador}</h1>
                    <p class="text-sm text-gray-500">Franquia: ${request.franquia} | Período: ${formatDate(request.dataInicio)} - ${formatDate(request.dataFim)}</p>
                `;
            }
            
            if (attachmentsList) {
                attachmentsList.innerHTML = '';
                const allAttachments = [
                    ...(request.anexos?.passagem ? [{type:'Passagem', name: request.anexos.passagem, id: 'passagem'}] : []),
                    ...(request.anexos?.hospedagem ? [{type:'Hospedagem', name: request.anexos.hospedagem, id: 'hospedagem'}] : []),
                    ...(request.anexos?.outros || [])
                ];

                if(allAttachments.length > 0) {
                    allAttachments.forEach(anexo => {
                        const anexoEl = document.createElement('div');
                        anexoEl.className = 'flex justify-between items-center bg-gray-50 p-3 rounded-lg border';
                        anexoEl.innerHTML = `
                            <div>
                                <p class="font-semibold text-sm text-gray-800">${anexo.name}</p>
                                <p class="text-xs text-gray-500">${anexo.desc || anexo.type}</p>
                            </div>
                            <button data-id="${anexo.id || anexo.name}" class="delete-attachment-btn text-red-400 hover:text-red-600">&times;</button>
                        `;
                        attachmentsList.appendChild(anexoEl);
                    });
                } else {
                    attachmentsList.innerHTML = `<p class="text-sm text-gray-500">Nenhum anexo adicionado.</p>`;
                }
            }
        };

        if (addAttachmentForm) {
            addAttachmentForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const desc = document.getElementById('attachment-desc').value;
                if(!selectedFile || !desc) {
                    showToast('Por favor, selecione um arquivo e adicione uma descrição.', false);
                    return;
                }
                const name = selectedFile.name;

                let requests = getRequests();
                const reqIdx = requests.findIndex(r => r.id == requestId);
                if (reqIdx !== -1) {
                    if (!requests[reqIdx].anexos) requests[reqIdx].anexos = {};
                    if (!requests[reqIdx].anexos.outros) requests[reqIdx].anexos.outros = [];
                    requests[reqIdx].anexos.outros.push({name, desc});
                    saveRequests(requests);
                    addAttachmentForm.reset();
                    fileNameDisplay.textContent = '';
                    selectedFile = null;
                    request = requests[reqIdx]; // Update local request object
                    renderAnexos();
                    showToast('Anexo adicionado com sucesso!');
                }
            });
        }
        
        if (attachmentsList) {
            attachmentsList.addEventListener('click', (e) => {
                if(e.target.closest('.delete-attachment-btn')) {
                    if (confirm('Tem certeza que deseja remover este anexo?')) {
                        const anexoId = e.target.closest('.delete-attachment-btn').dataset.id;
                        let requests = getRequests();
                        const reqIdx = requests.findIndex(r => r.id == requestId);
                        if (reqIdx !== -1) {
                            if (requests[reqIdx].anexos) {
                                if (anexoId === 'passagem') delete requests[reqIdx].anexos.passagem;
                                else if (anexoId === 'hospedagem') delete requests[reqIdx].anexos.hospedagem;
                                else if (requests[reqIdx].anexos.outros) {
                                    requests[reqIdx].anexos.outros = requests[reqIdx].anexos.outros.filter(a => a.name !== anexoId);
                                }
                                saveRequests(requests);
                                request = requests[reqIdx]; // Update local request object
                                renderAnexos();
                                showToast('Anexo removido.', false);
                            }
                        }
                    }
                }
            });
        }
        
        if (dropZone) {
            dropZone.addEventListener('click', () => fileInput.click());
            fileInput.addEventListener('change', () => {
                if(fileInput.files.length > 0) {
                    handleFile(fileInput.files[0]);
                }
            });
            
            dropZone.addEventListener('dragover', (e) => {
                e.preventDefault();
                dropZone.classList.add('border-indigo-500', 'bg-indigo-50');
            });

            dropZone.addEventListener('dragleave', () => {
                dropZone.classList.remove('border-indigo-500', 'bg-indigo-50');
            });
            
            dropZone.addEventListener('drop', (e) => {
                e.preventDefault();
                dropZone.classList.remove('border-indigo-500', 'bg-indigo-50');
                if(e.dataTransfer.files.length > 0) {
                    handleFile(e.dataTransfer.files[0]);
                }
            });

            function handleFile(file) {
                selectedFile = file;
                fileNameDisplay.textContent = `Arquivo selecionado: ${file.name}`;
            }
        }
        
        if(backBtn) backBtn.addEventListener('click', () => window.history.back());
        
        renderAnexos();
    }
    
    buildMenu();
});

