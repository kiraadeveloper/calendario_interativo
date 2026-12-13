const CHAVE = "calendario-notas";

const titulo = document.getElementById("titulo");
const grade = document.getElementById("dias");
const dataSelecionada = document.getElementById("data-selecionada");
const lista = document.getElementById("lista");
const campo = document.getElementById("texto");

const hoje = new Date();
let selecionado = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
let mesVisivel = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
let notas = carregar();
let editando = null; // índice da anotação em edição

const categoria = document.getElementById("categoria");
const botaoSalvar = document.getElementById("salvar");
const filtros = document.getElementById("filtros");

function carregar() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE)) || {};
  } catch {
    return {};
  }
}

function salvar() {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(notas));
  } catch {
    // sem armazenamento: as notas valem só até fechar a página
  }
}

// anotações antigas eram só texto
function normalizar(nota) {
  return typeof nota === "string" ? { texto: nota, categoria: "pessoal" } : nota;
}

function visivel(tipo) {
  return filtros.querySelector(`input[value="${tipo}"]`).checked;
}

// data da Páscoa (algoritmo de Meeus)
function pascoa(ano) {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return new Date(ano, Math.floor(n / 31) - 1, (n % 31) + 1);
}

function feriadoDe(data) {
  const fixos = {
    "1-1": "Ano Novo", "21-4": "Tiradentes", "1-5": "Dia do Trabalho",
    "7-9": "Independência", "12-10": "Nossa Sra. Aparecida", "2-11": "Finados",
    "15-11": "Proclamação da República", "20-11": "Consciência Negra", "25-12": "Natal",
  };
  const sextaSanta = pascoa(data.getFullYear());
  sextaSanta.setDate(sextaSanta.getDate() - 2);
  if (chaveDe(data) === chaveDe(sextaSanta)) return "Sexta-feira Santa";
  return fixos[`${data.getDate()}-${data.getMonth() + 1}`];
}

// chave no formato AAAA-MM-DD, usando o horário local
function chaveDe(data) {
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return `${data.getFullYear()}-${mes}-${dia}`;
}

function desenharCalendario() {
  const ano = mesVisivel.getFullYear();
  const mes = mesVisivel.getMonth();
  const nome = mesVisivel.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  titulo.textContent = nome.charAt(0).toUpperCase() + nome.slice(1);

  grade.innerHTML = "";
  const primeiroDiaSemana = new Date(ano, mes, 1).getDay();

  // 6 semanas fixas, para a altura não mudar entre os meses
  for (let i = 0; i < 42; i++) {
    const data = new Date(ano, mes, i - primeiroDiaSemana + 1);
    const chave = chaveDe(data);
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "dia";
    const numero = document.createElement("span");
    numero.className = "num";
    numero.textContent = data.getDate();
    botao.appendChild(numero);
    const eventos = (notas[chave] || []).map(normalizar);
    const feriado = feriadoDe(data);
    if (feriado) eventos.unshift({ texto: feriado, categoria: "feriado" });
    eventos.filter((e) => visivel(e.categoria)).forEach((e) => {
      const evento = document.createElement("span");
      evento.className = `evento ${e.categoria}`;
      evento.textContent = e.texto;
      botao.appendChild(evento);
    });
    botao.setAttribute("aria-label", data.toLocaleDateString("pt-BR"));
    if (data.getMonth() !== mes) botao.classList.add("fora");
    if (chave === chaveDe(hoje)) botao.classList.add("hoje");
    if (chave === chaveDe(selecionado)) botao.classList.add("selecionado");
    botao.addEventListener("click", () => selecionar(data));
    grade.appendChild(botao);
  }
}

function desenharNotas() {
  const chave = chaveDe(selecionado);
  dataSelecionada.textContent = selecionado.toLocaleDateString("pt-BR", {
    weekday: "long", day: "numeric", month: "long",
  });

  lista.innerHTML = "";
  (notas[chave] || []).map(normalizar).forEach((nota, indice) => {
    const item = document.createElement("li");
    item.className = nota.categoria;
    const span = document.createElement("span");
    span.textContent = nota.texto;

    const editar = document.createElement("button");
    editar.type = "button";
    editar.textContent = "✎";
    editar.setAttribute("aria-label", "Editar anotação");
    editar.addEventListener("click", () => {
      editando = indice;
      campo.value = nota.texto;
      categoria.value = nota.categoria;
      botaoSalvar.textContent = "Salvar";
      campo.focus();
    });

    const apagar = document.createElement("button");
    apagar.type = "button";
    apagar.textContent = "×";
    apagar.setAttribute("aria-label", "Apagar anotação");
    apagar.addEventListener("click", () => {
      notas[chave].splice(indice, 1);
      if (notas[chave].length === 0) delete notas[chave];
      cancelarEdicao();
      salvar();
      desenhar();
    });
    item.append(span, editar, apagar);
    lista.appendChild(item);
  });
}

function cancelarEdicao() {
  editando = null;
  campo.value = "";
  botaoSalvar.textContent = "Adicionar";
}

function desenhar() {
  desenharCalendario();
  desenharNotas();
}

function selecionar(data) {
  if (chaveDe(data) !== chaveDe(selecionado)) cancelarEdicao();
  selecionado = data;
  mesVisivel = new Date(data.getFullYear(), data.getMonth(), 1);
  desenhar();
}

function mudarMes(passo) {
  mesVisivel = new Date(mesVisivel.getFullYear(), mesVisivel.getMonth() + passo, 1);
  desenharCalendario();
}

document.getElementById("anterior").addEventListener("click", () => mudarMes(-1));
document.getElementById("proximo").addEventListener("click", () => mudarMes(1));
document.getElementById("hoje").addEventListener("click", () => {
  selecionar(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()));
});

filtros.addEventListener("change", desenharCalendario);

document.getElementById("form").addEventListener("submit", (evento) => {
  evento.preventDefault();
  const texto = campo.value.trim();
  if (!texto) return;
  const chave = chaveDe(selecionado);
  const nota = { texto, categoria: categoria.value };
  if (editando === null) (notas[chave] ||= []).push(nota);
  else notas[chave][editando] = nota;
  cancelarEdicao();
  salvar();
  desenhar();
});

desenhar();
