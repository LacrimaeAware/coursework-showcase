% Close open figures.
close all

%% Parameters
T_external = 2.5;     % Fixed external TMG (micromolar)
alpha = 100;
rho = 70;             % Repression
beta = 0.123*T_external^0.6;
nRuns = 120;
rng(1130)

% Initial levels and observation times
TMG0 = 1;
LacY0 = 20;
snapshotTimes = [5 30 100 500];  % Early response through the late window.
lateStart = 500;
endTime = 600;
clock = 0:endTime;

% Rows = runs, columns = clock times
lacy = zeros(nRuns,length(clock));
firstTMG = zeros(size(clock));

%% Gillespie
for run = 1:nRuns
    TMG = TMG0;
    LacY = LacY0;
    time = 0;
    j = 1;
    while j <= length(clock)
        v1 = beta*LacY;                      % TMG uptake
        v2 = TMG;                            % TMG loss
        v3 = alpha*(1+TMG^2)/(rho+TMG^2);    % LacY production
        v4 = LacY;                           % LacY loss
        total = v1+v2+v3+v4;
        nextTime = inf;
        if total > 0
            nextTime = time-log(rand)/total;
        end

        % The state holds until the next event.
        while j <= length(clock) && clock(j) < nextTime
            lacy(run,j) = LacY;
            if run == 1
                firstTMG(j) = TMG;
            end
            j = j+1;
        end
        if j > length(clock)
            break
        end

        event = rand*total;
        if event < v1
            TMG = TMG+1;
        elseif event < v1+v2
            TMG = TMG-1;
        elseif event < v1+v2+v3
            LacY = LacY+1;
        else
            LacY = LacY-1;
        end
        time = nextTime;
    end
end

%% Late-window visits
late = lacy(:,lateStart+1:end);
visitedLow = any(late < 10,2);     % One yes/no per run.
visitedHigh = any(late >= 60,2);
nBoth = sum(visitedLow & visitedHigh);
fprintf('At times %g-%g, %d of %d runs had readings both below 10 and at or above 60 LacY units.\n', ...
    lateStart,endTime,nBoth,nRuns)

%% Display
plot_histograms(clock,firstTMG,lacy,snapshotTimes,lateStart,late,fileparts(mfilename('fullpath')))

%% Figure code
function plot_histograms(clock,firstTMG,lacy,snapshotTimes,lateStart,late,folder)
    endTime = clock(end);
    nRuns = size(lacy,1);
    bins = 0:10:max(100,max(lacy(:))+10);
    blue = [0.14 0.41 0.52];

    % One run
    fig = figure('Name','One run','NumberTitle','off','WindowStyle','docked','Color','w','DefaultAxesFontSize',11)
    tmgAxes = subplot(2,1,1);
    plot(clock,firstTMG,'Color',blue)
    ylabel({'Internal TMG','(model units)'})
    box off
    lacAxes = subplot(2,1,2);
    plot(clock,lacy(1,:),'Color',blue)
    ylabel({'LacY level','(model units)'})
    xlabel('Time (model units)')
    box off
    linkaxes([tmgAxes lacAxes],'x')
    xlim([0 endTime])
    set(tmgAxes,'XTickLabel',[])
    sgtitle(fig,'One simulated run')
    set(fig,'PaperUnits','inches','PaperPosition',[0 0 7 5.3])
    print(fig,fullfile(folder,'lac-histogram-trace-matlab.png'),'-dpng','-r300')

    % One reading per run at each time
    fig = figure('Name','Snapshots','NumberTitle','off','WindowStyle','docked','Color','w','DefaultAxesFontSize',11)
    nTimes = length(snapshotTimes);
    nCols = 2;
    nRows = ceil(nTimes/nCols);
    panels = gobjects(nTimes,1);
    tallest = 0;
    for j = 1:nTimes
        t = snapshotTimes(j);
        values = lacy(:,t+1);  % One saved reading per run.
        panels(j) = subplot(nRows,nCols,j);
        bars = histogram(values,bins,'FaceColor',blue,'FaceAlpha',1,'EdgeColor','w');
        tallest = max(tallest,max(bars.Values));  % Same y-axis on every panel.
        title(sprintf('Time %g',t))
        if mod(j-1,nCols) == 0
            ylabel(sprintf('Runs (of %d)',nRuns))
        end
        if j+nCols > nTimes
            xlabel('LacY level (model units)')
        else
            set(panels(j),'XTickLabel',[])
        end
        box off
    end
    linkaxes(panels,'xy')
    xlim([0 bins(end)])
    ylim([0 1.1*tallest])
    sgtitle(fig,'LacY snapshots')
    set(fig,'PaperUnits','inches','PaperPosition',[0 0 8 6])
    print(fig,fullfile(folder,'lac-histogram-snapshots-matlab.png'),'-dpng','-r300')

    % Pool one reading per run at each whole time in the late window.
    counts = histcounts(late(:),bins);
    percent = 100*counts/numel(late);
    fig = figure('Name','Late readings','NumberTitle','off','WindowStyle','docked','Color','w','DefaultAxesFontSize',11)
    bar(bins(1:end-1)+5,percent,1,'FaceColor',blue,'EdgeColor','w')
    xlim([0 bins(end)])
    xlabel('LacY level (model units)')
    ylabel('Readings (%)')
    title(sprintf('Late LacY (t = %g-%g)',lateStart,endTime))
    box off
    set(fig,'PaperUnits','inches','PaperPosition',[0 0 7 4.5])
    print(fig,fullfile(folder,'lac-histogram-late-matlab.png'),'-dpng','-r300')
end
