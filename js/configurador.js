// js/configurador.js — Interface do Modal e Configurador de Pizza da LaPizzaNatal (PEX II)
import { CARDAPIO } from '../data/cardapio.js';
import { 
  obterTodasPizzas, 
  buscarPizzaPorId, 
  buscarBordaPorId, 
  calcularTotalConfiguracao, 
  validarConfiguracao,
  obterPrecoPizza
} from './regras.js';
import { adicionarAoCarrinho } from './carrinho.js';
import { formatarMoeda } from './utils.js';

/**
 * Estado atual da pizza sendo configurada no modal
 */
let configAtual = {
  sabor1: null,
  sabor2: null,
  tamanho: 'G',
  borda: null
};

// Referências aos elementos do DOM do modal
let modalEl = null;
let backdropEl = null;
let fecharBtnEl = null;
let nomePizzaEl = null;
let ingredientesEl = null;
let tamanhoBtnsContainerEl = null;
let toggleMeioAMeioEl = null;
let wrapperSegundoSaborEl = null;
let selectSegundoSaborEl = null;
let erroMeioAMeioEl = null;
let cartaoComposicaoMeioAMeioEl = null;
let composicaoSabor1NomeEl = null;
let composicaoSabor1IngredientesEl = null;
let composicaoSabor2NomeEl = null;
let composicaoSabor2IngredientesEl = null;
let btnTrocarSegundoSaborEl = null;
let painelBuscaSaboresEl = null;
let inputBuscaSaborEl = null;
let btnLimparBuscaSaborEl = null;
let listaSaboresContainerEl = null;
let msgSaboresVazioEl = null;
let countFiltroTodasEl = null;
let countFiltroSalgadasEl = null;
let countFiltroDocesEl = null;
let filtroCategoriaAtivo = 'todas';
let termoBuscaAtivo = '';
let bordasContainerEl = null;
let resumoNomeEl = null;
let resumoTamanhoEl = null;
let resumoBordaEl = null;
let resumoPrecoPizzaEl = null;
let resumoPrecoBordaEl = null;
let resumoTotalEl = null;
let resumoDetalhesEl = null;
let btnToggleResumoEl = null;
let btnToggleResumoTextEl = null;
let btnAdicionarCarrinhoEl = null;
let toastEl = null;

/**
 * Recolhe a gaveta de detalhes do resumo do pedido
 */
export function recolherResumo() {
  if (!resumoDetalhesEl || !btnToggleResumoEl) return;
  resumoDetalhesEl.classList.remove('expanded');
  resumoDetalhesEl.setAttribute('aria-hidden', 'true');
  btnToggleResumoEl.setAttribute('aria-expanded', 'false');
  if (btnToggleResumoTextEl) {
    btnToggleResumoTextEl.textContent = 'Ver resumo do pedido';
  }
}

/**
 * Expande a gaveta de detalhes do resumo do pedido
 */
export function expandirResumo() {
  if (!resumoDetalhesEl || !btnToggleResumoEl) return;
  resumoDetalhesEl.classList.add('expanded');
  resumoDetalhesEl.setAttribute('aria-hidden', 'false');
  btnToggleResumoEl.setAttribute('aria-expanded', 'true');
  if (btnToggleResumoTextEl) {
    btnToggleResumoTextEl.textContent = 'Ocultar resumo';
  }
}

/**
 * Alterna entre recolhido e expandido
 */
function alternarResumo() {
  if (!resumoDetalhesEl) return;
  const isExpanded = resumoDetalhesEl.classList.contains('expanded');
  if (isExpanded) {
    recolherResumo();
  } else {
    expandirResumo();
  }
}

/**
 * Exibe uma notificação temporária discreta
 * @param {string} mensagem 
 */
export function exibirToast(mensagem) {
  if (!toastEl) {
    toastEl = document.getElementById('toast-feedback');
  }
  if (!toastEl) return;

  toastEl.textContent = mensagem;
  toastEl.classList.add('visible');

  setTimeout(() => {
    toastEl.classList.remove('visible');
  }, 2500);
}

/**
 * Atualiza os valores do resumo e os preços nos botões em tempo real
 */
function atualizarInterfaceModal() {
  if (!configAtual.sabor1) return;

  const { sabor1, sabor2, tamanho, borda } = configAtual;

  // 1. Atualizar botões de tamanho com preços dinâmicos
  const tamanhos = ['P', 'M', 'G'];
  tamanhos.forEach(tam => {
    const btn = document.getElementById(`btn-tamanho-${tam}`);
    const precoEl = document.getElementById(`preco-tamanho-${tam}`);
    if (btn && precoEl) {
      // Se tiver sabor 2, calcula pela regra do sabor mais caro no tamanho correspondente
      const precoCalculado = sabor2 
        ? Math.max(obterPrecoPizza(sabor1, tam), obterPrecoPizza(sabor2, tam))
        : obterPrecoPizza(sabor1, tam);

      precoEl.textContent = formatarMoeda(precoCalculado);

      if (tam === tamanho) {
        btn.classList.add('selected');
        btn.setAttribute('aria-pressed', 'true');
      } else {
        btn.classList.remove('selected');
        btn.setAttribute('aria-pressed', 'false');
      }
    }
  });

  // 2. Atualizar estado das bordas
  const radiosBorda = document.querySelectorAll('input[name="opcao-borda"]');
  radiosBorda.forEach(radio => {
    const idBorda = radio.value;
    const isSelected = (!borda && idBorda === 'sem-borda') || (borda && borda.id === idBorda);
    radio.checked = isSelected;
    const labelCard = radio.closest('.borda-option-label');
    if (labelCard) {
      if (isSelected) {
        labelCard.classList.add('selected');
      } else {
        labelCard.classList.remove('selected');
      }
    }
  });

  // 3. Calcular totais de acordo com as regras de negócio
  const calculo = calcularTotalConfiguracao(sabor1, sabor2, tamanho, borda);

  // 4. Atualizar resumo visual
  if (resumoNomeEl) {
    if (sabor2) {
      resumoNomeEl.innerHTML = `<span class="badge-meio-a-meio">MEIO A MEIO</span> <strong>${sabor1.nome}</strong> + <strong>${sabor2.nome}</strong>`;
    } else {
      resumoNomeEl.textContent = sabor1.nome;
    }
  }

  if (resumoTamanhoEl) {
    const textoTamanho = tamanho === 'P' ? 'Pequena (P)' : tamanho === 'M' ? 'Média (M)' : 'Grande (G)';
    resumoTamanhoEl.textContent = textoTamanho;
  }

  if (resumoBordaEl) {
    resumoBordaEl.textContent = borda ? borda.nome : 'Sem borda';
  }

  if (resumoPrecoPizzaEl) {
    resumoPrecoPizzaEl.textContent = formatarMoeda(calculo.precoPizza);
  }

  if (resumoPrecoBordaEl) {
    resumoPrecoBordaEl.textContent = calculo.precoBorda > 0 ? `+ ${formatarMoeda(calculo.precoBorda)}` : 'R$ 0,00';
  }

  if (resumoTotalEl) {
    resumoTotalEl.textContent = formatarMoeda(calculo.total);
  }
}

/**
 * Normaliza uma string removendo acentos e convertendo para minúsculas
 * @param {string} texto
 * @returns {string}
 */
function normalizarTexto(texto) {
  if (!texto) return '';
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Atualiza o cartão visual de confirmação da composição da pizza meio a meio
 */
function atualizarCartaoComposicaoMeioAMeio() {
  if (!cartaoComposicaoMeioAMeioEl || !painelBuscaSaboresEl) return;

  if (configAtual.sabor2) {
    if (composicaoSabor1NomeEl) composicaoSabor1NomeEl.textContent = configAtual.sabor1.nome;
    if (composicaoSabor1IngredientesEl) composicaoSabor1IngredientesEl.textContent = configAtual.sabor1.ingredientes;
    if (composicaoSabor2NomeEl) composicaoSabor2NomeEl.textContent = configAtual.sabor2.nome;
    if (composicaoSabor2IngredientesEl) composicaoSabor2IngredientesEl.textContent = configAtual.sabor2.ingredientes;

    cartaoComposicaoMeioAMeioEl.style.display = 'block';
    painelBuscaSaboresEl.style.display = 'none';
  } else {
    cartaoComposicaoMeioAMeioEl.style.display = 'none';
    painelBuscaSaboresEl.style.display = 'block';
  }
}

/**
 * Exibe a mensagem de erro de validação para o segundo sabor
 * @param {string} mensagem
 */
function exibirErroMeioAMeio(mensagem) {
  if (erroMeioAMeioEl) {
    erroMeioAMeioEl.textContent = `⚠️ ${mensagem}`;
    erroMeioAMeioEl.style.display = 'flex';
  }
  if (wrapperSegundoSaborEl) {
    wrapperSegundoSaborEl.classList.add('has-error');
    wrapperSegundoSaborEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  if (inputBuscaSaborEl && painelBuscaSaboresEl && painelBuscaSaboresEl.style.display !== 'none') {
    inputBuscaSaborEl.focus();
  }
}

/**
 * Limpa a mensagem de erro de validação do meio a meio
 */
function limparErroMeioAMeio() {
  if (erroMeioAMeioEl) {
    erroMeioAMeioEl.style.display = 'none';
  }
  if (wrapperSegundoSaborEl) {
    wrapperSegundoSaborEl.classList.remove('has-error');
  }
}

/**
 * Renderiza os sabores disponíveis na lista com base na pesquisa e nos filtros
 */
function renderizarListaSabores() {
  if (!listaSaboresContainerEl || !configAtual.sabor1) return;

  const saborPrincipalId = configAtual.sabor1.id;
  const todasPizzas = obterTodasPizzas();

  // Filtrar excluindo o sabor principal (REGRA 9: nunca permitir o sabor principal no 2º sabor)
  const disponiveis = todasPizzas.filter(pizza => pizza.id !== saborPrincipalId);

  // Calcular contagens dinâmicas para os chips de categoria
  const contagemSalgadas = CARDAPIO.pizzasSalgadas.filter(p => p.id !== saborPrincipalId).length;
  const contagemDoces = CARDAPIO.pizzasDoces.filter(p => p.id !== saborPrincipalId).length;
  const contagemTodas = contagemSalgadas + contagemDoces;

  if (countFiltroTodasEl) countFiltroTodasEl.textContent = `(${contagemTodas})`;
  if (countFiltroSalgadasEl) countFiltroSalgadasEl.textContent = `(${contagemSalgadas})`;
  if (countFiltroDocesEl) countFiltroDocesEl.textContent = `(${contagemDoces})`;

  // Atualizar classe ativa dos filtros
  const filterChips = document.querySelectorAll('.filter-chip');
  filterChips.forEach(chip => {
    const categoria = chip.getAttribute('data-categoria');
    const isAtivo = categoria === filtroCategoriaAtivo;
    chip.classList.toggle('active', isAtivo);
    chip.setAttribute('aria-selected', isAtivo ? 'true' : 'false');
  });

  // Aplicar filtro de categoria
  let filtradas = disponiveis;
  if (filtroCategoriaAtivo === 'salgadas') {
    filtradas = filtradas.filter(pizza => CARDAPIO.pizzasSalgadas.some(p => p.id === pizza.id));
  } else if (filtroCategoriaAtivo === 'doces') {
    filtradas = filtradas.filter(pizza => CARDAPIO.pizzasDoces.some(p => p.id === pizza.id));
  }

  // Aplicar busca em tempo real (nome e ingredientes, case-insensitive e accent-insensitive)
  const termoNorm = normalizarTexto(termoBuscaAtivo);
  if (termoNorm) {
    filtradas = filtradas.filter(pizza => {
      const nomeNorm = normalizarTexto(pizza.nome);
      const ingNorm = normalizarTexto(pizza.ingredientes);
      return nomeNorm.includes(termoNorm) || ingNorm.includes(termoNorm);
    });
  }

  // Renderizar itens ou mensagem de vazio
  if (filtradas.length === 0) {
    listaSaboresContainerEl.innerHTML = '';
    if (msgSaboresVazioEl) msgSaboresVazioEl.style.display = 'flex';
  } else {
    if (msgSaboresVazioEl) msgSaboresVazioEl.style.display = 'none';

    let html = '';
    filtradas.forEach(pizza => {
      const isSalgada = CARDAPIO.pizzasSalgadas.some(p => p.id === pizza.id);
      const isSelected = configAtual.sabor2 && configAtual.sabor2.id === pizza.id;
      html += `
        <button type="button" 
          class="sabor-option-card ${isSelected ? 'selected' : ''}" 
          data-id="${pizza.id}" 
          role="option" 
          aria-selected="${isSelected ? 'true' : 'false'}">
          <div class="sabor-card-header">
            <span class="sabor-badge ${isSalgada ? 'badge-salgada' : 'badge-doce'}">
              ${isSalgada ? '🍕 Salgada' : '🍫 Doce'}
            </span>
            <strong class="sabor-card-title">${pizza.nome}</strong>
            ${isSelected ? '<span class="sabor-selected-indicator">✓ Selecionado</span>' : ''}
          </div>
          <p class="sabor-card-ingredients">${pizza.ingredientes}</p>
        </button>
      `;
    });
    listaSaboresContainerEl.innerHTML = html;

    // Vincular clique aos cards de sabor
    const cards = listaSaboresContainerEl.querySelectorAll('.sabor-option-card');
    cards.forEach(card => {
      card.addEventListener('click', () => {
        const id = card.getAttribute('data-id');
        selecionarSegundoSabor(id);
      });
    });
  }

  // Sincroniza o select oculto para máxima compatibilidade retroativa
  if (selectSegundoSaborEl) {
    selectSegundoSaborEl.innerHTML = '';
    const optPadrao = document.createElement('option');
    optPadrao.value = '';
    optPadrao.textContent = '-- Escolha o segundo sabor --';
    selectSegundoSaborEl.appendChild(optPadrao);

    disponiveis.forEach(pizza => {
      const opt = document.createElement('option');
      opt.value = pizza.id;
      opt.textContent = pizza.nome;
      if (configAtual.sabor2 && configAtual.sabor2.id === pizza.id) {
        opt.selected = true;
      }
      selectSegundoSaborEl.appendChild(opt);
    });
  }
}

/**
 * Seleciona o segundo sabor escolhido pelo usuário
 * @param {string} pizzaId
 */
function selecionarSegundoSabor(pizzaId) {
  if (!pizzaId) return;

  if (configAtual.sabor1 && pizzaId === configAtual.sabor1.id) {
    alert('Não é permitido escolher o mesmo sabor duas vezes.');
    return;
  }

  configAtual.sabor2 = buscarPizzaPorId(pizzaId);
  limparErroMeioAMeio();
  atualizarInterfaceModal();
  atualizarCartaoComposicaoMeioAMeio();
}

/**
 * Permite trocar o segundo sabor, reabrindo a busca
 */
function trocarSegundoSabor() {
  if (cartaoComposicaoMeioAMeioEl) cartaoComposicaoMeioAMeioEl.style.display = 'none';
  if (painelBuscaSaboresEl) painelBuscaSaboresEl.style.display = 'block';
  renderizarListaSabores();
  if (inputBuscaSaborEl) inputBuscaSaborEl.focus();
}

/**
 * Função mantida para retrocompatibilidade
 * @param {string} saborPrincipalId
 */
function popularSelectSegundoSabor(saborPrincipalId) {
  renderizarListaSabores();
}

/**
 * Renderiza as opções de borda dentro do modal
 */
function renderizarOpcoesBordas() {
  if (!bordasContainerEl) return;

  let html = `
    <label class="borda-option-label selected">
      <input type="radio" name="opcao-borda" value="sem-borda" checked>
      <div class="borda-option-content">
        <span class="borda-option-name">Sem borda</span>
        <span class="borda-option-price">R$ 0,00</span>
      </div>
    </label>
  `;

  CARDAPIO.bordas.forEach(borda => {
    html += `
      <label class="borda-option-label">
        <input type="radio" name="opcao-borda" value="${borda.id}">
        <div class="borda-option-content">
          <span class="borda-option-name">${borda.nome}</span>
          <span class="borda-option-price">+ ${formatarMoeda(borda.preco)}</span>
        </div>
      </label>
    `;
  });

  bordasContainerEl.innerHTML = html;

  // Adicionar ouvintes para seleção única de borda
  const radios = bordasContainerEl.querySelectorAll('input[name="opcao-borda"]');
  radios.forEach(radio => {
    radio.addEventListener('change', () => {
      if (radio.value === 'sem-borda') {
        configAtual.borda = null;
      } else {
        configAtual.borda = buscarBordaPorId(radio.value);
      }
      atualizarInterfaceModal();
    });
  });
}

let elementoFocoAnteriorConfigurador = null;

/**
 * Verifica se um elemento pode receber foco com segurança fora do modal ocultado
 * @param {HTMLElement|null} el
 * @param {HTMLElement|null} modalRef
 * @returns {boolean}
 */
function podeReceberFocoForaDoModal(el, modalRef) {
  if (!el || typeof el.focus !== 'function') return false;
  if (typeof document === 'undefined' || !document.body || !document.body.contains(el)) return false;
  if (el === document.body || el === document.documentElement) return false;
  if (modalRef && modalRef.contains(el)) return false;

  if (typeof el.closest === 'function') {
    if (el.closest('[aria-hidden="true"]')) return false;
    const modalAncestral = el.closest('.modal-dialog');
    if (
      modalAncestral &&
      (modalAncestral === modalRef ||
        !modalAncestral.classList.contains('active') ||
        modalAncestral.getAttribute('aria-hidden') === 'true')
    ) {
      return false;
    }
  }

  let atual = el;
  while (atual && atual !== document.body && atual !== document.documentElement) {
    if (atual === modalRef) return false;
    if (typeof atual.getAttribute === 'function' && atual.getAttribute('aria-hidden') === 'true') {
      return false;
    }
    if (atual.classList && typeof atual.classList.contains === 'function' && atual.classList.contains('modal-dialog')) {
      if (!atual.classList.contains('active')) return false;
    }
    if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
      const estilo = window.getComputedStyle(atual);
      if (estilo.display === 'none' || estilo.visibility === 'hidden' || estilo.opacity === '0') {
        return false;
      }
    }
    atual = atual.parentElement || null;
  }

  return true;
}

/**
 * Abre o configurador para a pizza indicada
 * @param {string} pizzaId 
 * @param {string} [tamanhoInicial='G']
 */
export function abrirConfigurador(pizzaId, tamanhoInicial = 'G') {
  const pizza = buscarPizzaPorId(pizzaId);
  if (!pizza) {
    console.error(`Pizza não encontrada com id: ${pizzaId}`);
    return;
  }

  if (!modalEl) inicializarElementosModal();

  const cardAcionador = typeof document !== 'undefined'
    ? document.querySelector(`.clickable-pizza[data-id="${pizzaId}"]`)
    : null;
  const candidatoAtivo = typeof document !== 'undefined' ? document.activeElement : null;

  if (podeReceberFocoForaDoModal(cardAcionador, modalEl)) {
    elementoFocoAnteriorConfigurador = cardAcionador;
  } else if (podeReceberFocoForaDoModal(candidatoAtivo, modalEl)) {
    elementoFocoAnteriorConfigurador = candidatoAtivo;
  } else {
    elementoFocoAnteriorConfigurador = null;
  }

  // Validar tamanho inicial ('P', 'M' ou 'G', fallback 'G')
  const tamanhoValido = ['P', 'M', 'G'].includes(tamanhoInicial) ? tamanhoInicial : 'G';

  // Inicializar estado limpo com o tamanho selecionado
  configAtual = {
    sabor1: pizza,
    sabor2: null,
    tamanho: tamanhoValido,
    borda: null
  };

  // Preencher dados do sabor principal
  if (nomePizzaEl) nomePizzaEl.textContent = pizza.nome;
  if (ingredientesEl) ingredientesEl.textContent = pizza.ingredientes;

  // Resetar Meio a Meio
  if (toggleMeioAMeioEl) toggleMeioAMeioEl.checked = false;
  if (wrapperSegundoSaborEl) wrapperSegundoSaborEl.style.display = 'none';
  filtroCategoriaAtivo = 'todas';
  termoBuscaAtivo = '';
  if (inputBuscaSaborEl) inputBuscaSaborEl.value = '';
  if (btnLimparBuscaSaborEl) btnLimparBuscaSaborEl.style.display = 'none';
  limparErroMeioAMeio();
  atualizarCartaoComposicaoMeioAMeio();
  renderizarListaSabores();

  // Renderizar opções de borda
  renderizarOpcoesBordas();

  // Garantir que os detalhes do resumo iniciem sempre recolhidos
  recolherResumo();

  // Atualizar tudo
  atualizarInterfaceModal();

  // Redefinir rolagem para o topo do corpo do modal
  const modalBodyEl = modalEl ? modalEl.querySelector('.modal-body') : null;
  if (modalBodyEl) {
    modalBodyEl.scrollTop = 0;
  }

  // Exibir modal
  modalEl.classList.add('active');
  if (backdropEl) backdropEl.classList.add('active');
  modalEl.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');

  // Foco no botão de fechar para acessibilidade
  if (fecharBtnEl) fecharBtnEl.focus();
}

/**
 * Fecha o configurador
 */
export function fecharConfigurador() {
  if (!modalEl) return;

  if (
    typeof document !== 'undefined' &&
    document.activeElement &&
    (modalEl.contains(document.activeElement) || document.activeElement === backdropEl)
  ) {
    if (typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
  }

  const cardPizzaAtual = (typeof document !== 'undefined' && configAtual.sabor1)
    ? document.querySelector(`.clickable-pizza[data-id="${configAtual.sabor1.id}"]`)
    : null;
  const fallbackCartBtn = typeof document !== 'undefined' ? document.getElementById('cart-indicator') : null;

  let destinoFoco = null;
  if (podeReceberFocoForaDoModal(cardPizzaAtual, modalEl)) {
    destinoFoco = cardPizzaAtual;
  } else if (podeReceberFocoForaDoModal(elementoFocoAnteriorConfigurador, modalEl)) {
    destinoFoco = elementoFocoAnteriorConfigurador;
  } else if (podeReceberFocoForaDoModal(fallbackCartBtn, modalEl)) {
    destinoFoco = fallbackCartBtn;
  }

  if (destinoFoco) {
    destinoFoco.focus({ preventScroll: true });
  }

  if (
    typeof document !== 'undefined' &&
    document.activeElement &&
    modalEl.contains(document.activeElement) &&
    typeof document.activeElement.blur === 'function'
  ) {
    document.activeElement.blur();
  }

  modalEl.classList.remove('active');
  if (backdropEl) backdropEl.classList.remove('active');
  modalEl.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('modal-open');
  recolherResumo();
  limparErroMeioAMeio();
}

/**
 * Ação de adicionar ao carrinho
 */
function acaoAdicionarAoCarrinho() {
  // Validação obrigatória Meio a Meio: se o toggle estiver ativado, exigir a seleção de um segundo sabor
  if (toggleMeioAMeioEl && toggleMeioAMeioEl.checked && !configAtual.sabor2) {
    exibirErroMeioAMeio('Escolha o segundo sabor para continuar.');
    return;
  }

  const validacao = validarConfiguracao(configAtual);
  if (!validacao.valido) {
    alert(validacao.erro);
    return;
  }

  const { sabor1, sabor2, tamanho, borda } = configAtual;
  const calculo = calcularTotalConfiguracao(sabor1, sabor2, tamanho, borda);

  const itemAdicionado = adicionarAoCarrinho({
    sabor1,
    sabor2,
    tamanho,
    borda,
    precoPizza: calculo.precoPizza,
    precoBorda: calculo.precoBorda,
    total: calculo.total
  });

  fecharConfigurador();
  exibirToast(`🍕 ${itemAdicionado.nome} adicionada ao carrinho!`);
}

/**
 * Inicializa referências e ouvintes de evento do modal
 */
export function inicializarElementosModal() {
  modalEl = document.getElementById('modal-configurador');
  backdropEl = document.getElementById('modal-backdrop');
  fecharBtnEl = document.getElementById('btn-fechar-modal');
  nomePizzaEl = document.getElementById('modal-pizza-nome');
  ingredientesEl = document.getElementById('modal-pizza-ingredientes');
  tamanhoBtnsContainerEl = document.getElementById('modal-tamanhos-container');
  toggleMeioAMeioEl = document.getElementById('toggle-meio-a-meio');
  wrapperSegundoSaborEl = document.getElementById('wrapper-segundo-sabor');
  selectSegundoSaborEl = document.getElementById('select-segundo-sabor');
  erroMeioAMeioEl = document.getElementById('meio-a-meio-erro');
  cartaoComposicaoMeioAMeioEl = document.getElementById('cartao-composicao-meio-a-meio');
  composicaoSabor1NomeEl = document.getElementById('composicao-sabor1-nome');
  composicaoSabor1IngredientesEl = document.getElementById('composicao-sabor1-ingredientes');
  composicaoSabor2NomeEl = document.getElementById('composicao-sabor2-nome');
  composicaoSabor2IngredientesEl = document.getElementById('composicao-sabor2-ingredientes');
  btnTrocarSegundoSaborEl = document.getElementById('btn-trocar-segundo-sabor');
  painelBuscaSaboresEl = document.getElementById('painel-busca-sabores');
  inputBuscaSaborEl = document.getElementById('input-busca-sabor');
  btnLimparBuscaSaborEl = document.getElementById('btn-limpar-busca-sabor');
  listaSaboresContainerEl = document.getElementById('lista-sabores-container');
  msgSaboresVazioEl = document.getElementById('msg-sabores-vazio');
  countFiltroTodasEl = document.getElementById('count-filtro-todas');
  countFiltroSalgadasEl = document.getElementById('count-filtro-salgadas');
  countFiltroDocesEl = document.getElementById('count-filtro-doces');
  bordasContainerEl = document.getElementById('modal-bordas-container');
  resumoNomeEl = document.getElementById('resumo-pizza-nome');
  resumoTamanhoEl = document.getElementById('resumo-pizza-tamanho');
  resumoBordaEl = document.getElementById('resumo-pizza-borda');
  resumoPrecoPizzaEl = document.getElementById('resumo-preco-pizza');
  resumoPrecoBordaEl = document.getElementById('resumo-preco-borda');
  resumoTotalEl = document.getElementById('resumo-total-valor');
  resumoDetalhesEl = document.getElementById('modal-resumo-detalhes');
  btnToggleResumoEl = document.getElementById('btn-toggle-resumo');
  btnToggleResumoTextEl = document.getElementById('btn-toggle-resumo-text');
  btnAdicionarCarrinhoEl = document.getElementById('btn-adicionar-carrinho');
  toastEl = document.getElementById('toast-feedback');

  if (!modalEl) return;

  // Ouvinte: Alternar detalhes do resumo
  if (btnToggleResumoEl) {
    btnToggleResumoEl.addEventListener('click', alternarResumo);
  }

  // Ouvinte: Fechar modal
  if (fecharBtnEl) fecharBtnEl.addEventListener('click', fecharConfigurador);
  if (backdropEl) backdropEl.addEventListener('click', fecharConfigurador);
  if (modalEl) {
    modalEl.addEventListener('click', (e) => {
      if (e.target === modalEl) fecharConfigurador();
    });
  }

  // Ouvinte: Tecla ESC para acessibilidade
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalEl && modalEl.classList.contains('active')) {
      fecharConfigurador();
    }
  });

  // Ouvintes: Botões de tamanho P, M, G
  ['P', 'M', 'G'].forEach(tam => {
    const btn = document.getElementById(`btn-tamanho-${tam}`);
    if (btn) {
      btn.addEventListener('click', () => {
        configAtual.tamanho = tam;
        atualizarInterfaceModal();
      });
    }
  });

  // Ouvinte: Trocar segundo sabor
  if (btnTrocarSegundoSaborEl) {
    btnTrocarSegundoSaborEl.addEventListener('click', trocarSegundoSabor);
  }

  // Ouvinte: Campo de pesquisa em tempo real
  if (inputBuscaSaborEl) {
    inputBuscaSaborEl.addEventListener('input', (e) => {
      termoBuscaAtivo = (e && e.target && typeof e.target.value === 'string')
        ? e.target.value
        : (inputBuscaSaborEl.value || '');
      if (btnLimparBuscaSaborEl) {
        btnLimparBuscaSaborEl.style.display = termoBuscaAtivo.length > 0 ? 'inline-flex' : 'none';
      }
      renderizarListaSabores();
    });
  }

  // Ouvinte: Botão limpar pesquisa
  if (btnLimparBuscaSaborEl) {
    btnLimparBuscaSaborEl.addEventListener('click', () => {
      termoBuscaAtivo = '';
      if (inputBuscaSaborEl) {
        inputBuscaSaborEl.value = '';
        inputBuscaSaborEl.focus();
      }
      btnLimparBuscaSaborEl.style.display = 'none';
      renderizarListaSabores();
    });
  }

  // Ouvinte: Filtros de categoria
  const filterChips = document.querySelectorAll('.filter-chip');
  filterChips.forEach(chip => {
    chip.addEventListener('click', () => {
      filtroCategoriaAtivo = chip.getAttribute('data-categoria') || 'todas';
      renderizarListaSabores();
    });
  });

  // Ouvinte: Toggle de Meio a Meio
  if (toggleMeioAMeioEl) {
    toggleMeioAMeioEl.addEventListener('change', () => {
      const ativado = toggleMeioAMeioEl.checked;
      limparErroMeioAMeio();

      if (wrapperSegundoSaborEl) {
        wrapperSegundoSaborEl.style.display = ativado ? 'block' : 'none';
      }

      if (!ativado) {
        configAtual.sabor2 = null;
        filtroCategoriaAtivo = 'todas';
        termoBuscaAtivo = '';
        if (inputBuscaSaborEl) inputBuscaSaborEl.value = '';
        if (btnLimparBuscaSaborEl) btnLimparBuscaSaborEl.style.display = 'none';
        atualizarCartaoComposicaoMeioAMeio();
      } else {
        if (configAtual.sabor2) {
          atualizarCartaoComposicaoMeioAMeio();
        } else {
          if (cartaoComposicaoMeioAMeioEl) cartaoComposicaoMeioAMeioEl.style.display = 'none';
          if (painelBuscaSaboresEl) painelBuscaSaboresEl.style.display = 'block';
          renderizarListaSabores();
        }
      }
      atualizarInterfaceModal();
    });
  }

  // Ouvinte: Adicionar ao Carrinho
  if (btnAdicionarCarrinhoEl) {
    btnAdicionarCarrinhoEl.addEventListener('click', acaoAdicionarAoCarrinho);
  }
}
