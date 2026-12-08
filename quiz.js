(() => {
  const shortRoundSize = 10;
  const letters = ["A", "B", "C", "D"];
  const quizUrl = lesson => "#quizler/" + encodeURIComponent(lesson.id);
  const lessonUrl = lesson => "#ders/" + encodeURIComponent(lesson.id);
  const sourceUrl = (lesson, question) =>
    lessonUrl(lesson) + "/" + encodeURIComponent(lesson.editions[0].id) + "/" + question.slide;

  function shuffled(items) {
    const result = items.slice();
    for (let index = result.length - 1; index > 0; index--) {
      const other = Math.floor(Math.random() * (index + 1));
      [result[index], result[other]] = [result[other], result[index]];
    }
    return result;
  }

  function makeRound(bank, count) {
    const questions = shuffled(bank).slice(0, count).map(question => {
      const order = shuffled(question.options.map((_, index) => index));
      return {
        ...question,
        options: order.map(index => question.options[index]),
        answer: order.indexOf(question.answer)
      };
    });
    return { questions, index: 0, answers: [], finished: false };
  }

  function sourceLink(url, label) {
    return `<a class="quiz-source" href="${url}" target="_blank" rel="noopener">${label}<span class="sr-only"> (yeni sekme)</span></a>`;
  }

  function breadcrumb(lesson) {
    return `<nav class="quiz-trail" aria-label="Gezinme yolu">
      <a href="#kitaplik">Ders kitaplığı</a><span aria-hidden="true">/</span>
      ${lesson ? '<a href="#quizler">Quizler</a>' : '<span aria-current="page">Quizler</span>'}
    </nav>`;
  }

  function catalogView(main, catalog, escapeHtml, missing) {
    const available = catalog.filter(lesson => window.lessonQuizzes[lesson.id]);
    const groups = [...new Set(available.map(lesson => lesson.group))];
    document.title = "Istılah ve lügat quizleri · Ders Halkası";
    main.innerHTML = `<section class="quiz-page">
      ${breadcrumb()}
      <header class="quiz-heading">
        <h1>Istılah ve lügat quizleri</h1>
        <p>Bir ders seç. Kısa turda kendini dene veya bütün lügat ve ıstılah sorularını çöz.</p>
        ${missing ? '<p role="status">Aradığın quiz bulunamadı. Aşağıdan bir ders seçebilirsin.</p>' : ''}
      </header>
      <div class="quiz-groups">
        ${groups.map(group => `<section class="quiz-group">
          <h2>${escapeHtml(group)}</h2>
          <div class="quiz-card-grid">
            ${available.filter(lesson => lesson.group === group).map(lesson =>
              `<a class="quiz-card" href="${quizUrl(lesson)}">
                <strong>${escapeHtml(lesson.title)}</strong>
                <span class="quiz-card-count">${window.lessonQuizzes[lesson.id].length} soruluk havuz</span>
                <span class="quiz-card-action">Quizi aç</span>
              </a>`
            ).join("")}
          </div>
        </section>`).join("")}
      </div>
    </section>`;
  }

  function renderStart(main, lesson, bank, escapeHtml) {
    main.innerHTML = `<section class="quiz-page">
      ${breadcrumb(lesson)}
      <div class="quiz-shell">
        <header class="quiz-heading">
          <h1>${escapeHtml(lesson.title)}</h1>
          <p>Her turda soru ve seçenek sırası karışır. Her cevaptan sonra açıklamayı ve kaynak slaytı görebilirsin.</p>
        </header>
        <section class="quiz-panel" aria-labelledby="quiz-start-title">
          <h2 id="quiz-start-title">Kaç soru çözmek istersin?</h2>
          <div class="quiz-actions">
            ${bank.length > shortRoundSize ? `<button class="quiz-button" type="button" data-quiz-start="${shortRoundSize}">Kısa tur · ${shortRoundSize} soru</button>` : ""}
            <button class="quiz-button${bank.length > shortRoundSize ? " secondary" : ""}" type="button" data-quiz-start="${bank.length}">Tüm sorular · ${bank.length} soru</button>
          </div>
        </section>
      </div>
    </section>`;
  }

  function renderRun(main, lesson, run, escapeHtml) {
    const { questions } = run;
    const current = questions[run.index];
    const heading = `<header class="quiz-heading">
      <h1>${escapeHtml(lesson.title)}</h1>
      ${sourceLink(lessonUrl(lesson), "Ders sunumunu aç")}
    </header>`;
    let body;

    if (run.finished) {
      const score = questions.filter((question, index) => question.answer === run.answers[index]).length;
      body = `<div class="quiz-panel">
        <h2 id="quiz-result" tabindex="-1">Quiz sonucu</h2>
        <p class="quiz-score"><strong>${score} / ${questions.length}</strong> doğru</p>
        <details class="quiz-review">
          <summary>Cevapları gözden geçir</summary>
          <ol>${questions.map((question, index) => `<li>
            <strong>${escapeHtml(question.prompt)}</strong>
            ${run.answers[index] !== question.answer ? '<p><strong>Senin cevabın</strong> · ' + escapeHtml(question.options[run.answers[index]]) + '</p>' : ''}
            <p><strong>Doğru cevap</strong> · ${escapeHtml(question.options[question.answer])}</p>
            <p>${escapeHtml(question.explanation)}</p>
            ${sourceLink(sourceUrl(lesson, question), question.slide + ". slaytı aç")}
          </li>`).join("")}</ol>
        </details>
        <div class="quiz-actions">
          <button class="quiz-button" type="button" data-quiz-restart>Yeni tur çöz</button>
          <a class="quiz-button secondary" href="#quizler">Diğer quizler</a>
        </div>
      </div>`;
    } else {
      const choice = run.answers[run.index];
      const answered = choice !== undefined;
      const correct = choice === current.answer;
      body = `<div class="quiz-progress">
        <label for="quiz-progress">Soru ${run.index + 1} / ${questions.length}</label>
        <progress id="quiz-progress" max="${questions.length}" value="${run.index + Number(answered)}"></progress>
      </div>
      <form class="quiz-panel">
        <h2 id="quiz-question" tabindex="-1">${escapeHtml(current.prompt)}</h2>
        <fieldset class="quiz-options" aria-labelledby="quiz-question" ${answered ? "disabled" : ""}>
          <legend class="sr-only">Bir seçenek işaretle</legend>
          ${current.options.map((option, index) => {
            const state = answered && index === current.answer ? " is-correct" :
              answered && index === choice ? " is-incorrect" : "";
            return `<label class="quiz-option${state}">
              <input type="radio" name="answer" value="${index}" ${index === choice ? "checked" : ""} required>
              <span class="quiz-option-letter" aria-hidden="true">${letters[index]}</span>
              <span>${escapeHtml(option)}</span>
            </label>`;
          }).join("")}
        </fieldset>
        ${answered ? `<div class="quiz-feedback" data-result="${correct ? "correct" : "incorrect"}" tabindex="-1">
          <strong>${correct ? "Doğru cevap" : "Yanlış cevap"}</strong>
          ${correct ? "" : '<p><strong>Doğru seçenek</strong> · ' + escapeHtml(current.options[current.answer]) + '</p>'}
          <p>${escapeHtml(current.explanation)}</p>
          ${sourceLink(sourceUrl(lesson, current), "Kaynak · " + current.slide + ". slayt")}
        </div>` : ""}
        <div class="quiz-actions">
          ${answered
            ? `<button class="quiz-button" type="button" data-quiz-next>${run.index + 1 === questions.length ? "Sonucu gör" : "Sonraki soru"}</button>`
            : '<button class="quiz-button" type="submit">Cevabı kontrol et</button>'}
        </div>
      </form>`;
    }

    main.innerHTML = `<section class="quiz-page">
      ${breadcrumb(lesson)}
      <div class="quiz-shell">${heading}${body}</div>
    </section>`;
  }

  window.renderQuiz = function renderQuiz(main, catalog, lessonId, escapeHtml) {
    const lesson = catalog.find(item => item.id === lessonId && window.lessonQuizzes[item.id]);
    if (!lesson) {
      catalogView(main, catalog, escapeHtml, Boolean(lessonId));
      return;
    }

    const bank = window.lessonQuizzes[lesson.id];
    let run;
    document.title = lesson.title + " · Quizler · Ders Halkası";

    function redraw(focusTarget) {
      renderRun(main, lesson, run, escapeHtml);
      if (focusTarget) main.querySelector(focusTarget)?.focus();
      const form = main.querySelector("form");
      form?.addEventListener("submit", event => {
        event.preventDefault();
        if (run.answers[run.index] !== undefined) return;
        const selected = form.querySelector('input[name="answer"]:checked');
        if (!selected) return;
        run.answers[run.index] = Number(selected.value);
        redraw(".quiz-feedback");
      });
      main.querySelector("[data-quiz-next]")?.addEventListener("click", () => {
        if (run.index + 1 < run.questions.length) {
          run.index++;
          redraw("#quiz-question");
        } else {
          run.finished = true;
          redraw("#quiz-result");
        }
      });
      main.querySelector("[data-quiz-restart]")?.addEventListener("click", () => {
        run = makeRound(bank, run.questions.length);
        redraw("#quiz-question");
      });
    }

    renderStart(main, lesson, bank, escapeHtml);
    main.querySelectorAll("[data-quiz-start]").forEach(button => {
      button.addEventListener("click", () => {
        run = makeRound(bank, Number(button.dataset.quizStart));
        redraw("#quiz-question");
      });
    });
  };
})();

