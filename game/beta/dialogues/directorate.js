/* BETA-02. Russian wording from the author-approved sequence and GDD 0.5,
   section 23. The connecting lines and localizations are provisional. */
const ALGAR_KATRIN_CONTINUATION = [
 ['katrin',4,'Так что Вам всё-таки нужно, Каор?','What is it you need, Kaor?','Entonces, ¿qué necesita, Kaor?'],
 ['irel',1,'Как приятно, что Вы всё-таки решили поинтересоваться. Я к мистеру Кельту.','How nice of you to finally ask. I’m here to see Mr Kelt.','Qué amable de su parte preguntar por fin. Vengo a ver al señor Kelt.'],
 ['katrin',2,'На пороге опять стоит шторм, впустить?','There’s a storm on our doorstep again. Shall I let her in?','Hay otra tormenta en la puerta. ¿La dejo pasar?','call'],
 ['kelt',0,'Катрин, не говори так об Ирэль. Пусть входит, пожалуйста.','Katrin, don’t talk about Irel like that. Please let her in.','Katrin, no hables así de Irel. Déjala pasar, por favor.','reply'],
 ['katrin',3,'Доставай свой кристалл, я передам доступ… Ой, а я и забыла, что тебе теперь нельзя иметь собственный кристалл.','Take out your crystal; I’ll transfer access… Oh, I forgot, you’re no longer allowed your own crystal.','Saca tu cristal; te transferiré el acceso… Ah, olvidaba que ya no te permiten tener uno propio.','linkor'],
 ['irel',1,'Как хорошо, что хоть у Вас память на месте.','How fortunate that at least your memory is intact.','Qué suerte que al menos conserve la memoria.','linkor'],
 ['katrin',1,'Держи рабочий Линкор. Надеюсь, дорогу ты не забыла…','Here, take the office Linkor. I hope you still remember the way…','Toma el Linkor de trabajo. Espero que no hayas olvidado el camino…','handover']
];
const ALGAR_KELT_DIALOGUES = [
 ['kelt','welcome','skeptic','О, Ирэль! А я как раз собирался тебя искать.','Oh, Irel! I was just about to come looking for you.','¡Oh, Irel! Justo iba a buscarte.'],
 ['irel','welcome','plea','Дядя Вэран, у меня к тебе небольшая просьба.','Uncle Veran, I have a small favour to ask.','Tío Veran, tengo un pequeño favor que pedirte.'],
 ['kelt','welcome','skeptic','Дай угадаю. Солитен?','Let me guess. Soliten?','Déjame adivinar. ¿Soliten?'],
 ['irel','welcome','smirk','Ну вот, даже объяснять ничего не пришлось.','Well, I didn’t even have to explain.','Vaya, ni siquiera tuve que explicarlo.'],
 ['kelt','serious','skeptic','Боюсь, что мне придётся тебя огорчить. Я уже разговаривал с руководством.','I’m afraid I have bad news. I’ve already spoken to the leadership.','Me temo que tengo malas noticias. Ya hablé con la dirección.'],
 ['irel','serious','glasses','И?','And?','¿Y?'],
 ['kelt','serious','glasses','Отказали.','They refused.','Se negaron.'],
 ['irel','serious','annoyed','Да какого плира?!','What in the name of the Plir?!','¡¿Qué demonios de plir?!'],
 ['kelt','serious','annoyed','Ирэль…','Irel…','Irel…'],
 ['irel','thoughtful','tired','Да молчу я, молчу.','Fine, I’ll be quiet.','Vale, ya me callo.'],
 ['kelt','welcome','tired','Поверь, будь это в моей власти, ты бы уже сидела в комнате допроса.','Believe me, if it were up to me, you would already be in the interrogation room.','Créeme, si dependiera de mí, ya estarías en la sala de interrogatorios.'],
 ['irel','welcome','tired','Знаю…','I know…','Lo sé…'],
 ['kelt','thoughtful','skeptic','Просто наберись терпения, Ирэль. Со временем всё утрясётся. Люди перестанут видеть в тебе угрозу, снова начнут тебе доверять. Нужно лишь немного времени.','Just be patient, Irel. Things will settle down. People will stop seeing you as a threat and learn to trust you again. It just takes a little time.','Ten paciencia, Irel. Con el tiempo todo se calmará. Dejarán de verte como una amenaza y volverán a confiar en ti. Solo hace falta un poco de tiempo.'],
 ['irel','thoughtful','annoyed','Как жаль, что людям достаточно одного твоего промаха, чтобы забыть о сотне хороших поступков.','What a shame that one mistake is enough to make people forget a hundred good deeds.','Qué pena que baste un error para que la gente olvide cien buenas acciones.'],
 ['kelt','thoughtful','skeptic','Людям свойственно запоминать то, что их напугало, а не то, за что они должны быть благодарны. Но это не значит, что их мнение нельзя изменить.','People tend to remember what frightened them, not what they should be grateful for. But that doesn’t mean their minds cannot be changed.','La gente recuerda lo que le asustó, no aquello por lo que debería estar agradecida. Pero eso no significa que no pueda cambiar de opinión.'],
 ['irel','thoughtful','tired','И сколько мне ещё предстоит доказывать, что я не ходячая катастрофа?','How much longer must I prove that I’m not a walking disaster?','¿Cuánto tiempo más tendré que demostrar que no soy una catástrofe andante?'],
 ['kelt','welcome','tired','Не знаю. Но я верю в тебя.','I don’t know. But I believe in you.','No lo sé. Pero creo en ti.'],
 ['irel','welcome','smirk','Хоть кто-то в этом здании.','At least someone in this building does.','Al menos alguien en este edificio.'],
 ['kelt','welcome','smirk','Ну же, выше нос. Не позволяй чужому мнению определять, чего ты стоишь.','Come on, chin up. Don’t let other people’s opinions determine your worth.','Vamos, levanta la cabeza. No dejes que la opinión de otros determine lo que vales.'],
 ['irel','welcome','glasses','В таком случае начну с того, что перестану спорить с каждым, кто носит эту звезду. Хотя бы до обеда.','Then I will start by not arguing with everyone wearing that star. At least until lunch.','Entonces empezaré por no discutir con todo el que lleve esa estrella. Al menos hasta el almuerzo.'],
 ['kelt','welcome','pleased','Достойное начало. Только не забудь, что за каждой печатью и каждым отказом всё-таки стоит человек.','A worthy start. Just remember that behind every seal and every refusal, there is still a person.','Un buen comienzo. Recuerda que detrás de cada sello y cada negativa sigue habiendo una persona.'],
 ['irel','welcome','smirk','А я-то думала, что за печатями здесь прячутся исключительно горы бумаг.','And here I thought nothing but mountains of paperwork hid behind those seals.','Y yo que pensaba que detrás de esos sellos solo se escondían montañas de papeles.'],
 ['kelt','welcome','pleased','Иногда и то и другое. Береги себя, Ирэль.','Sometimes both. Take care of yourself, Irel.','A veces las dos cosas. Cuídate, Irel.'],
 ['irel','welcome','smirk','Спасибо, дядя Вэран.','Thank you, Uncle Veran.','Gracias, tío Veran.']
];
