clc
close all

% Parameters
T_external = 10;             % Held fixed throughout each run.
par.alpha = 100;
par.rho = 167.1;
par.beta = 0.123*T_external^0.6;
endTime = 30;
nRuns = 50;
rng('shuffle')              % 'shuffle' = Random Each Time

% Initial
TMG0 = 1;
LacY0 = 20;

% Storage
timeHistory = [];                 % Time matrix: rows = runs, columns = saved steps.
LacYHistory = [];                 % LacY matrix; each row is one run's history vector.
historyLength = zeros(nRuns,1);    % Number of valid history entries in each row.

% Gillespie
for runIndex = 1:nRuns             % Same starting conditions for each run.
    TMG = TMG0;             % Current scalar value; TMG history is not saved.
    LacY = LacY0;           % Current scalar value; history saved in LacYHistory.
    time = 0;
    historyIndex = 1;
    timeHistory(runIndex,historyIndex) = time;
    LacYHistory(runIndex,historyIndex) = LacY;

    while time < endTime
        v1 = par.beta*LacY;                          % TMG gain.
        v2 = TMG;                                     % TMG loss.
        v3 = par.alpha*(1+TMG^2)/(par.rho+TMG^2); % LacY production.
        v4 = LacY;                                   % LacY loss.
        vTotal = v1+v2+v3+v4;

        if vTotal <= 0
            break
        end

        waitingTimeDraw = rand;          % Choose the waiting time.
        waitingTime = -log(waitingTimeDraw)/vTotal;
        if time+waitingTime > endTime
            break
        end
        time = time+waitingTime;

        reactionDraw = rand;          % Choose one event using its share of the total rate.
        if reactionDraw < v1/vTotal
            TMG = TMG+1;
        elseif reactionDraw < (v1+v2)/vTotal
            TMG = TMG-1;
        elseif reactionDraw < (v1+v2+v3)/vTotal
            LacY = LacY+1;
        else
            LacY = LacY-1;
        end

        historyIndex = historyIndex+1;
        timeHistory(runIndex,historyIndex) = time;     % Same column can have different times across runs.
        LacYHistory(runIndex,historyIndex) = LacY;
    end

    historyIndex = historyIndex+1;
    timeHistory(runIndex,historyIndex) = endTime;      % Hold the last value until endTime.
    LacYHistory(runIndex,historyIndex) = LacY;
    historyLength(runIndex) = historyIndex;
end

% Deterministic
[odeTime,odeState] = ode15s(@Lac_Model,[0 endTime],[TMG0 LacY0],[],par); % Same parameters and start.

% Plot all runs together. Red curve is deterministic.
figure(1)
set(gcf,'WindowStyle','docked')
hold on
for runIndex = 1:nRuns
    stochasticLine = stairs(timeHistory(runIndex,1:historyLength(runIndex)), ...
        LacYHistory(runIndex,1:historyLength(runIndex)), 'Color',[0.75 0.75 0.75]);
end
odeLine = plot(odeTime,odeState(:,2),'r','LineWidth',2);
xlabel('Time (model units)')
ylabel('LacY expression')
title(['TMG(0)=' num2str(TMG0) ', LacY(0)=' num2str(LacY0) ...
    '; external TMG=' num2str(T_external) ' micromolar'])
legend([stochasticLine odeLine],{[num2str(nRuns) ' Gillespie runs'],'Deterministic ODE'}, ...
    'Location','best')
xlim([0 endTime])
hold off

% Model
function stateRates = Lac_Model(time,state,par)
TMG = state(1);
LacY = state(2);
dTMG = par.beta*LacY-TMG;
dLacY = par.alpha*(1+TMG^2)/(par.rho+TMG^2)-LacY;
stateRates = [dTMG dLacY]';
end
