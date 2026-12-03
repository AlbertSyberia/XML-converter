const form = document.getElementById('xml-form');
const message = document.getElementById('message');

const MAX_FILES = 6;

async function parser(fileXML) {
  const text = await fileXML.text();
  const doc = new DOMParser().parseFromString(text, 'application/xml');

  const parserError = doc.querySelector('parsererror');
  if (parserError) {
    throw new Error('Некорректный XML');
  }
  return doc;
}

function actionChoice() {
  const radio = document.querySelector('input[name="choice"]:checked');
  return radio ? radio.value : null;
}

function getPath(el) {
  const parts = [];
  while (el && el.nodeType === Node.ELEMENT_NODE) {
    parts.unshift(el.localName);
    el = el.parentNode;
  }
  return '/' + parts.join('/');
}

function findAndReplace(doc, searchValue, replaceValue) {
  const found = [];

  const walker = doc.createTreeWalker(
    doc.documentElement,
    NodeFilter.SHOW_TEXT
  );
  let textNode;
  while ((textNode = walker.nextNode())) {
    if (textNode.nodeValue.includes(searchValue)) {
      found.push({
        type: 'текст',
        path: getPath(textNode.parentNode),
        oldValue: textNode.nodeValue.trim(),
      });
      textNode.nodeValue = textNode.nodeValue.replaceAll(searchValue, replaceValue);
    }
  }


  doc.querySelectorAll('*').forEach((el) => {
    for (const attr of el.attributes) {
      if (attr.value.includes(searchValue)) {
        found.push({
          type: 'атрибут @' + attr.name,
          path: getPath(el),
          oldValue: attr.value,
        });
        attr.value = attr.value.replaceAll(searchValue, replaceValue);
      }
    }
  });

  return found;
}

function send(xmlTree) {
  const SEARCH_VALUE = '058-004-004609';
  const REPLACE_VALUE = '058-002-050229';

  const found = findAndReplace(xmlTree, SEARCH_VALUE, REPLACE_VALUE);

  if (found.length === 0) {
    message.textContent = 'Значение не найдено';
    message.classList.add('error')
  } else {
    message.textContent = `Заменено совпадений: ${found.length}`;
    message.classList.add('error')
  }

  return xmlTree;
}

function load(treeXML) {
  const SEARCH_VALUE = '058-002-050229';
  const REPLACE_VALUE = '058-004-004609';

  const found = findAndReplace(treeXML, SEARCH_VALUE, REPLACE_VALUE);

  if (found.length === 0) {
    message.textContent = 'Значение не найдено';
    message.classList.add('error')
  } else {
    message.textContent = `Заменено совпадений: ${found.length}`;
    message.classList.add('error')
  }

  return treeXML;
}

function downloadXML(doc, fileName) {
  const serializer = new XMLSerializer();
  let xmlString = serializer.serializeToString(doc);

  if (!xmlString.startsWith('<?xml')) {
    xmlString = '<?xml version="1.0" encoding="UTF-8"?>\n' + xmlString;
  }

  const blob = new Blob([xmlString], { type: 'application/xml' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const input = form.querySelector('input[type="file"]');
  const files = input.files;

  if (files.length === 0) {
    message.textContent = 'Выберите хотя бы один файл';
    message.classList.add('error')
    return;
  }

  if (files.length > MAX_FILES) {
    message.textContent = `Можно обработать не более ${MAX_FILES} файлов одновременно`;
    message.classList.add('error')
    return;
  }

  for (const file of files) {
    try {
      const treeXML = await parser(file);
      const select = actionChoice();

      switch (select) {
        case 'send':
          const newTreeXML = send(treeXML);
          downloadXML(newTreeXML, file.name);
          break;
        case 'load':
          const newXML = load(treeXML);
          downloadXML(newXML, file.name);
          break;
        default:
          message.textContent = 'Не выбрано действие';
          message.classList.add('error')
      }
    } catch (err) {
      console.error(err);
      message.textContent = 'Ошибка: ' + err.message;
      message.classList.add('error')
    }
  }
});
