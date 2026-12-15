% E + S <-> ES -> E + P
clc
rng(1116)

%% Parameters
k1 = 0.002;
k_1 = 0.1;
k2 = 0.05;
nRuns = 100;
tSlices = [10 50 100 500 1500 5000];
f = 0.5;                   % Window half-width: t-f < time < t+f.
tEnd = max(tSlices) + f;

% Initial conditions
substrateCounts = [50 100 200 300 400 500];
enzymeCounts = [5 10 20 30 50 75 100];
curvePairs = [5 500; 20 200; 100 50]; % [E0 S0]

%% Checks
assert(nRuns >= 2 && nRuns == fix(nRuns))                  % Whole runs, at least 2.
assert(f > 0 && all(tSlices >= f) && all(diff(tSlices) > 0)) % Valid time windows.
assert(all(substrateCounts >= 0) && all(enzymeCounts >= 0)) % Nonnegative counts.
assert(all([k1 k_1 k2] >= 0))                              % Nonnegative rates.

%% Simulation
curveTimes = unique([logspace(0,log10(tEnd),180) tSlices]);
meanCurves = NaN(size(curvePairs,1),length(curveTimes));
CV = NaN(length(substrateCounts),length(enzymeCounts),length(tSlices));
avgP = CV;
sdP = CV;
nSamples = zeros(size(CV));
nCoveredRuns = zeros(size(CV));
snapshotCV = CV;

for i = 1:length(substrateCounts)
    for j = 1:length(enzymeCounts)
        A0 = substrateCounts(i);
        E0 = enzymeCounts(j);
        curve = find(curvePairs(:,1) == E0 & curvePairs(:,2) == A0,1);
        sampleTimes = tSlices;
        if ~isempty(curve)
            sampleTimes = curveTimes;
        end
        P = zeros(nRuns,length(sampleTimes));
        P_all = [];
        t_all = [];
        run_all = [];

        for run = 1:nRuns
            A = A0;
            E = E0;
            EA = 0;
            product = 0;
            time = 0;
            slice = 1;

            while time < tEnd
                a1 = k1*A*E;    % Binding: E + S -> ES.
                a2 = k_1*EA;    % Unbinding: ES -> E + S.
                a3 = k2*EA;     % Product: ES -> E + P.
                a0 = a1+a2+a3;
                if a0 == 0
                    break
                end
                dt = -log(rand)/a0;

                % Sample at fixed times.
                while slice <= length(sampleTimes) && sampleTimes(slice) < time+dt
                    P(run,slice) = product;
                    slice = slice+1;
                end
                if time+dt > tEnd
                    break
                end
                time = time+dt;
                r = rand*a0;

                if r < a1
                    A = A-1;
                    E = E-1;
                    EA = EA+1;
                elseif r < a1+a2
                    A = A+1;
                    E = E+1;
                    EA = EA-1;
                else
                    E = E+1;
                    EA = EA-1;
                    product = product+1;
                end
                t_all(end+1) = time;
                P_all(end+1) = product;
                run_all(end+1) = run;
            end
            P(run,slice:end) = product;
        end
        if ~isempty(curve)
            meanCurves(curve,:) = mean(P,1);
        end

        % Window statistics.
        for s = 1:length(tSlices)
            t_lb = tSlices(s)-f;
            t_ub = tSlices(s)+f;
            ind = find(t_all > t_lb & t_all < t_ub);
            nSamples(i,j,s) = length(ind);
            nCoveredRuns(i,j,s) = length(unique(run_all(ind)));
            if ~isempty(ind)
                avgP(i,j,s) = mean(P_all(ind));
            end
            if length(ind) >= 2
                sdP(i,j,s) = std(P_all(ind),0);
                if avgP(i,j,s) > 0
                    CV(i,j,s) = sdP(i,j,s)/avgP(i,j,s);
                end
            end
            snapshot = P(:,sampleTimes == tSlices(s));
            if mean(snapshot) > 0
                snapshotCV(i,j,s) = std(snapshot,0)/mean(snapshot);
            end
        end
    end
    fprintf('Substrate %g: finished %g enzyme settings.\n',A0,length(enzymeCounts))
end

%% Heat maps
validCV = CV(isfinite(CV));
maxCV = 1;
if ~isempty(validCV) && max(validCV) > 0
    maxCV = max(validCV);
end
figure(1), clf
set(gcf,'WindowStyle','docked','Color','w', ...
    'Name','Product CV: centered event windows','NumberTitle','off')
layout = tiledlayout(ceil(length(tSlices)/3),min(3,length(tSlices)), ...
    'TileSpacing','compact','Padding','compact');
for s = 1:length(tSlices)
    nexttile
    h = imagesc(CV(:,:,s));
    set(h,'AlphaData',isfinite(CV(:,:,s)))
    axis xy
    set(gca,'Color',[0.82 0.82 0.82], ...
        'FontSize',11, ...
        'XTick',1:length(enzymeCounts),'XTickLabel',enzymeCounts, ...
        'YTick',1:length(substrateCounts),'YTickLabel',substrateCounts)
    title(sprintf('t = %g, f = %g',tSlices(s),f))
    caxis([0 maxCV])
end
colormap(turbo)
cb = colorbar;
cb.Layout.Tile = 'east';
ylabel(cb,'CV')
title(layout,'Product CV (event samples)')
xlabel(layout,'E_0 (enzyme count)')
ylabel(layout,'S_0 (substrate count)')

%% Mean product
figure(2), clf
set(gcf,'WindowStyle','docked','Color','w', ...
    'Name','Mean product','NumberTitle','off')
hold on
colors = lines(size(curvePairs,1));
curveLabels = cell(size(curvePairs,1),1);
for c = 1:size(curvePairs,1)
    percent = 100*meanCurves(c,:)/curvePairs(c,2);
    semilogx(curveTimes,percent,'LineWidth',2,'Color',colors(c,:))
    [~,points] = ismember(tSlices,curveTimes);
    semilogx(tSlices,percent(points),'o','Color',colors(c,:), ...
        'MarkerFaceColor',colors(c,:),'HandleVisibility','off')
    curveLabels{c} = sprintf('E_0 = %g, S_0 = %g',curvePairs(c,:));
end
set(gca,'XScale','log','FontSize',12)
legend(curveLabels,'Location','southeast')
for s = 1:length(tSlices)
    xline(tSlices(s),':',sprintf('t = %g',tSlices(s)), ...
        'LabelVerticalAlignment','middle','HandleVisibility','off');
end
xlim([curveTimes(1) curveTimes(end)])
ylim([0 105])
xlabel('Model time (log scale)')
ylabel('Mean product (% of initial substrate)')
title('Mean product')
grid on
